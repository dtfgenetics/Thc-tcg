-- Genetic Wars M2 / #6 / #28. Run as a dedicated migration owner on a fresh isolated DB.
-- No player-facing SQL privileges. Authentication and trusted actor binding belong to the server.
BEGIN;
CREATE SCHEMA gw;
REVOKE ALL ON SCHEMA gw FROM PUBLIC;
SET LOCAL search_path=gw,pg_catalog;
CREATE TABLE profiles(
 user_id text PRIMARY KEY CHECK(length(user_id) BETWEEN 1 AND 128),
 display_name text NOT NULL CHECK(length(btrim(display_name)) BETWEEN 1 AND 80),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE catalog_releases(
 release_id text PRIMARY KEY, rules_hash text NOT NULL CHECK(rules_hash~'^[a-f0-9]{64}$'),
 catalog_hash text NOT NULL CHECK(catalog_hash~'^[a-f0-9]{64}$'),
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','playtest','released')),
 deck_size int NOT NULL DEFAULT 30 CHECK(deck_size=30),
 min_strains int NOT NULL DEFAULT 15 CHECK(min_strains=15),
 standard_copies int NOT NULL DEFAULT 2 CHECK(standard_copies=2),
 devastation_copies int NOT NULL DEFAULT 1 CHECK(devastation_copies=1),
 max_devastation int NOT NULL DEFAULT 3 CHECK(max_devastation=3),
 sealed_at timestamptz,
 CHECK((state='draft')=(sealed_at IS NULL))
);
CREATE TABLE card_definitions(gameplay_id text PRIMARY KEY);
CREATE TABLE release_cards(
 release_id text REFERENCES catalog_releases, gameplay_id text REFERENCES card_definitions,
 category text NOT NULL CHECK(category IN ('Strain','Environment','Equipment','Pressure')),
 devastation boolean NOT NULL DEFAULT false, effect_version text NOT NULL,
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 PRIMARY KEY(release_id,gameplay_id)
);
CREATE TABLE card_editions(
 edition_id text PRIMARY KEY, gameplay_id text NOT NULL REFERENCES card_definitions,
 art_hash text NOT NULL CHECK(art_hash~'^[a-f0-9]{64}$'), collector_number text NOT NULL,
 UNIQUE(edition_id,gameplay_id)
);
CREATE TABLE release_editions(
 release_id text NOT NULL, edition_id text NOT NULL, gameplay_id text NOT NULL,
 PRIMARY KEY(release_id,edition_id),
 FOREIGN KEY(release_id,gameplay_id) REFERENCES release_cards,
 FOREIGN KEY(edition_id,gameplay_id) REFERENCES card_editions(edition_id,gameplay_id)
);
CREATE TABLE starter_templates(
 release_id text REFERENCES catalog_releases, starter_id text NOT NULL,
 PRIMARY KEY(release_id,starter_id)
);
CREATE TABLE starter_entries(
 release_id text NOT NULL, starter_id text NOT NULL, edition_id text NOT NULL,
 quantity int NOT NULL CHECK(quantity BETWEEN 1 AND 30),
 PRIMARY KEY(release_id,starter_id,edition_id),
 FOREIGN KEY(release_id,starter_id) REFERENCES starter_templates,
 FOREIGN KEY(release_id,edition_id) REFERENCES release_editions
);
CREATE TABLE inventory(
 user_id text REFERENCES profiles, edition_id text REFERENCES card_editions,
 quantity int NOT NULL CHECK(quantity>=0), PRIMARY KEY(user_id,edition_id)
);
CREATE TABLE starter_grants(
 user_id text REFERENCES profiles, release_id text NOT NULL, starter_id text NOT NULL,
 granted_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,release_id),
 FOREIGN KEY(release_id,starter_id) REFERENCES starter_templates
);
CREATE TABLE inventory_ledger(
 user_id text NOT NULL REFERENCES profiles, release_id text NOT NULL REFERENCES catalog_releases,
 grant_key text NOT NULL, edition_id text NOT NULL REFERENCES card_editions,
 delta int NOT NULL CHECK(delta>0), source text NOT NULL CHECK(source='starter'),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,release_id,grant_key,edition_id),
 FOREIGN KEY(release_id,edition_id) REFERENCES release_editions
);
CREATE TABLE decks(
 deck_id text PRIMARY KEY, owner_id text NOT NULL REFERENCES profiles,
 release_id text NOT NULL REFERENCES catalog_releases, revision int NOT NULL CHECK(revision>0),
 name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 80),
 UNIQUE(deck_id,release_id)
);
CREATE TABLE deck_entries(
 deck_id text NOT NULL, release_id text NOT NULL, edition_id text NOT NULL,
 quantity int NOT NULL CHECK(quantity BETWEEN 1 AND 30), PRIMARY KEY(deck_id,edition_id),
 FOREIGN KEY(deck_id,release_id) REFERENCES decks(deck_id,release_id) ON DELETE CASCADE,
 FOREIGN KEY(release_id,edition_id) REFERENCES release_editions
);
-- Private match records: binary state needs a reference-preserving, versioned codec.
-- These tables do not implement the command transaction or reconnect service.
CREATE TABLE matches(
 match_id text PRIMARY KEY, release_id text NOT NULL REFERENCES catalog_releases,
 version bigint NOT NULL DEFAULT 0 CHECK(version>=0), status text NOT NULL CHECK(status IN ('waiting','active','finished')),
 state_codec text NOT NULL, private_state bytea NOT NULL, deadline timestamptz,
 UNIQUE(match_id,release_id)
);
CREATE TABLE match_seats(
 match_id text NOT NULL REFERENCES matches, seat smallint CHECK(seat IN (0,1)),
 user_id text NOT NULL REFERENCES profiles, deck_snapshot jsonb NOT NULL CHECK(jsonb_typeof(deck_snapshot)='array'),
 PRIMARY KEY(match_id,seat), UNIQUE(match_id,user_id)
);
CREATE TABLE match_commands(
 match_id text NOT NULL, user_id text NOT NULL, command_id text NOT NULL,
 payload_hash text NOT NULL CHECK(payload_hash~'^[a-f0-9]{64}$'),
 outcome jsonb NOT NULL CHECK(jsonb_typeof(outcome)='object'),
 PRIMARY KEY(match_id,user_id,command_id),
 FOREIGN KEY(match_id,user_id) REFERENCES match_seats(match_id,user_id)
);
CREATE TABLE match_events(
 match_id text REFERENCES matches, version bigint CHECK(version>0),
 private_event jsonb NOT NULL, PRIMARY KEY(match_id,version)
);
CREATE TABLE match_outbox(
 match_id text NOT NULL, version bigint NOT NULL, delivered_at timestamptz,
 PRIMARY KEY(match_id,version), FOREIGN KEY(match_id,version) REFERENCES match_events
);
CREATE TABLE match_rewards(
 match_id text NOT NULL, user_id text NOT NULL, reward_kind text NOT NULL,
 PRIMARY KEY(match_id,user_id,reward_kind), FOREIGN KEY(match_id,user_id) REFERENCES match_seats(match_id,user_id)
);
CREATE TABLE admin_audit(
 audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor text NOT NULL,
 operation text NOT NULL, record_id text NOT NULL, before_data jsonb, after_data jsonb, created_at timestamptz DEFAULT now()
);
CREATE INDEX decks_owner_idx ON decks(owner_id);
CREATE INDEX matches_status_idx ON matches(status,deadline);
CREATE INDEX outbox_pending_idx ON match_outbox(match_id,version) WHERE delivered_at IS NULL;
-- Once sealed, release contents cannot drift during a duel. Row lock serializes sealing with edits.
CREATE FUNCTION guard_release_children() RETURNS trigger LANGUAGE plpgsql SET search_path=gw,pg_catalog AS $$
DECLARE rid text; st text;
BEGIN
 IF TG_OP='UPDATE' AND NEW.release_id<>OLD.release_id THEN RAISE EXCEPTION 'RELEASE_ID_IMMUTABLE'; END IF;
 IF TG_OP='DELETE' THEN rid:=OLD.release_id; ELSE rid:=NEW.release_id; END IF;
 SELECT state INTO st FROM catalog_releases WHERE release_id=rid FOR UPDATE;
 IF st IS DISTINCT FROM 'draft' THEN RAISE EXCEPTION 'RELEASE_SEALED'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
CREATE TRIGGER guard_cards BEFORE INSERT OR UPDATE OR DELETE ON release_cards FOR EACH ROW EXECUTE FUNCTION guard_release_children();
CREATE TRIGGER guard_editions BEFORE INSERT OR UPDATE OR DELETE ON release_editions FOR EACH ROW EXECUTE FUNCTION guard_release_children();
CREATE TRIGGER guard_starters BEFORE INSERT OR UPDATE OR DELETE ON starter_templates FOR EACH ROW EXECUTE FUNCTION guard_release_children();
CREATE TRIGGER guard_starter_entries BEFORE INSERT OR UPDATE OR DELETE ON starter_entries FOR EACH ROW EXECUTE FUNCTION guard_release_children();
CREATE FUNCTION deny_mutation() RETURNS trigger LANGUAGE plpgsql SET search_path=gw,pg_catalog AS $$
BEGIN RAISE EXCEPTION 'IMMUTABLE_RECORD'; END $$;
CREATE TRIGGER immutable_editions BEFORE UPDATE OR DELETE ON card_editions FOR EACH ROW EXECUTE FUNCTION deny_mutation();
CREATE TRIGGER immutable_ledger BEFORE UPDATE OR DELETE ON inventory_ledger FOR EACH ROW EXECUTE FUNCTION deny_mutation();
CREATE TRIGGER immutable_grants BEFORE UPDATE OR DELETE ON starter_grants FOR EACH ROW EXECUTE FUNCTION deny_mutation();
CREATE TRIGGER immutable_seats BEFORE UPDATE OR DELETE ON match_seats FOR EACH ROW EXECUTE FUNCTION deny_mutation();
CREATE FUNCTION guard_release() RETURNS trigger LANGUAGE plpgsql SET search_path=gw,pg_catalog AS $$
BEGIN
 IF TG_OP='INSERT' THEN IF NEW.state<>'draft' THEN RAISE EXCEPTION 'START_AS_DRAFT'; END IF; RETURN NEW; END IF;
 IF OLD.state<>'draft' THEN RAISE EXCEPTION 'RELEASE_SEALED'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF NEW.release_id<>OLD.release_id THEN RAISE EXCEPTION 'RELEASE_ID_IMMUTABLE'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_release BEFORE INSERT OR UPDATE OR DELETE ON catalog_releases FOR EACH ROW EXECUTE FUNCTION guard_release();
-- Input is a JSON array of unique edition_id/quantity pairs, not trusted card stats.
CREATE FUNCTION validate_deck(p_user text,p_release text,p_entries jsonb,p_ownership boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SET search_path=gw,pg_catalog AS $$
DECLARE r catalog_releases%ROWTYPE; n bigint; matched bigint; total bigint; strains bigint; devastation bigint;
BEGIN
 SELECT * INTO STRICT r FROM catalog_releases WHERE release_id=p_release;
 IF r.state='draft' AND p_ownership THEN RAISE EXCEPTION 'RELEASE_NOT_SEALED'; END IF;
 IF p_entries IS NULL OR jsonb_typeof(p_entries)<>'array' THEN RAISE EXCEPTION 'INVALID_ENTRIES'; END IF;
 IF jsonb_array_length(p_entries) NOT BETWEEN 1 AND 30 THEN RAISE EXCEPTION 'INVALID_ENTRIES'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_entries) x WHERE jsonb_typeof(x)<>'object') THEN RAISE EXCEPTION 'INVALID_ENTRIES'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_entries) x WHERE
    NOT (x ? 'edition_id' AND x ? 'quantity') OR (x-'edition_id'-'quantity')<>'{}'::jsonb
    OR jsonb_typeof(x->'edition_id') IS DISTINCT FROM 'string'
    OR jsonb_typeof(x->'quantity') IS DISTINCT FROM 'number'
    OR (x->>'quantity') !~ '^[1-9][0-9]?$') THEN RAISE EXCEPTION 'INVALID_ENTRIES'; END IF;
 SELECT count(*),count(DISTINCT x.edition_id) INTO n,matched FROM jsonb_to_recordset(p_entries) x(edition_id text,quantity int);
 IF n<>matched THEN RAISE EXCEPTION 'DUPLICATE_EDITION'; END IF;
 SELECT count(*),coalesce(sum(x.quantity),0),coalesce(sum(x.quantity) FILTER(WHERE c.category='Strain'),0),
 coalesce(sum(x.quantity) FILTER(WHERE c.devastation),0) INTO matched,total,strains,devastation
 FROM jsonb_to_recordset(p_entries) x(edition_id text,quantity int)
 JOIN release_editions e ON e.release_id=p_release AND e.edition_id=x.edition_id
 JOIN release_cards c ON c.release_id=e.release_id AND c.gameplay_id=e.gameplay_id;
 IF matched<>n THEN RAISE EXCEPTION 'UNAVAILABLE_EDITION'; END IF;
 IF total<>r.deck_size OR strains<r.min_strains OR devastation>r.max_devastation THEN RAISE EXCEPTION 'DECK_COMPOSITION'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_to_recordset(p_entries) x(edition_id text,quantity int)
 JOIN release_editions e ON e.release_id=p_release AND e.edition_id=x.edition_id
 JOIN release_cards c ON c.release_id=e.release_id AND c.gameplay_id=e.gameplay_id
 GROUP BY e.gameplay_id,c.devastation HAVING sum(x.quantity)>CASE WHEN c.devastation THEN r.devastation_copies ELSE r.standard_copies END)
 THEN RAISE EXCEPTION 'COPY_LIMIT'; END IF;
 IF p_ownership AND EXISTS(SELECT 1 FROM jsonb_to_recordset(p_entries) x(edition_id text,quantity int)
 LEFT JOIN inventory i ON i.user_id=p_user AND i.edition_id=x.edition_id WHERE coalesce(i.quantity,0)<x.quantity)
 THEN RAISE EXCEPTION 'NOT_OWNED'; END IF;
END $$;
-- All supported ownership/deck mutations serialize on the trusted actor's profile row.
CREATE FUNCTION grant_starter(p_user text,p_release text,p_starter text) RETURNS boolean
LANGUAGE plpgsql SET search_path=gw,pg_catalog AS $$
DECLARE existing text; entries jsonb; inserted int;
BEGIN
 PERFORM 1 FROM profiles WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'UNKNOWN_PLAYER'; END IF;
 IF NOT EXISTS(SELECT 1 FROM catalog_releases WHERE release_id=p_release AND state IN ('playtest','released')) THEN RAISE EXCEPTION 'RELEASE_NOT_SEALED'; END IF;
 SELECT starter_id INTO existing FROM starter_grants WHERE user_id=p_user AND release_id=p_release;
 IF FOUND THEN IF existing<>p_starter THEN RAISE EXCEPTION 'STARTER_ALREADY_CHOSEN'; END IF; RETURN false; END IF;
 SELECT jsonb_agg(jsonb_build_object('edition_id',edition_id,'quantity',quantity)) INTO entries FROM starter_entries WHERE release_id=p_release AND starter_id=p_starter;
 PERFORM validate_deck(p_user,p_release,entries,false);
 INSERT INTO starter_grants VALUES(p_user,p_release,p_starter,now());
 INSERT INTO inventory_ledger(user_id,release_id,grant_key,edition_id,delta,source)
 SELECT p_user,p_release,'initial_starter',edition_id,quantity,'starter' FROM starter_entries WHERE release_id=p_release AND starter_id=p_starter;
 INSERT INTO inventory(user_id,edition_id,quantity)
 SELECT p_user,edition_id,quantity FROM starter_entries WHERE release_id=p_release AND starter_id=p_starter
 ON CONFLICT(user_id,edition_id) DO UPDATE SET quantity=inventory.quantity+EXCLUDED.quantity;
 RETURN true;
END $$;
CREATE FUNCTION save_deck(p_user text,p_deck text,p_release text,p_name text,p_expected int,p_entries jsonb)
RETURNS int LANGUAGE plpgsql SET search_path=gw,pg_catalog AS $$
DECLARE d decks%ROWTYPE; next_revision int;
BEGIN
 IF p_expected IS NULL OR p_expected<0 OR p_deck IS NULL OR p_name IS NULL THEN RAISE EXCEPTION 'INVALID_DECK'; END IF;
 PERFORM 1 FROM profiles WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'UNKNOWN_PLAYER'; END IF;
 SELECT * INTO d FROM decks WHERE deck_id=p_deck FOR UPDATE;
 IF FOUND THEN
  IF d.owner_id<>p_user OR d.release_id<>p_release THEN RAISE EXCEPTION 'DECK_UNAVAILABLE'; END IF;
  IF d.revision<>p_expected THEN RAISE EXCEPTION 'STALE_REVISION'; END IF;
  next_revision:=d.revision+1;
 ELSE
  IF p_expected<>0 THEN RAISE EXCEPTION 'STALE_REVISION'; END IF; next_revision:=1;
 END IF;
 PERFORM validate_deck(p_user,p_release,p_entries,true);
 IF next_revision=1 THEN INSERT INTO decks VALUES(p_deck,p_user,p_release,1,p_name);
 ELSE UPDATE decks SET revision=next_revision,name=p_name WHERE deck_id=p_deck; DELETE FROM deck_entries WHERE deck_id=p_deck; END IF;
 INSERT INTO deck_entries SELECT p_deck,p_release,x.edition_id,x.quantity FROM jsonb_to_recordset(p_entries) x(edition_id text,quantity int);
 RETURN next_revision;
END $$;
-- No default access for arbitrary database users. Dedicated runtime role to be designed with auth API.
REVOKE ALL ON ALL TABLES IN SCHEMA gw FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA gw FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA gw FROM PUBLIC;
COMMIT;
