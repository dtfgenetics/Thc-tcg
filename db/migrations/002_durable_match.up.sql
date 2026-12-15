-- N02: only explicitly bound playtest releases can create durable matches.
BEGIN;
ALTER TABLE gw.catalog_releases ADD COLUMN runtime_fingerprint text CHECK(runtime_fingerprint~'^[a-f0-9]{64}$');
CREATE TABLE gw.match_initialization(
 match_id text PRIMARY KEY REFERENCES gw.matches,
 random_inputs jsonb NOT NULL CHECK(jsonb_typeof(random_inputs)='array'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER immutable_initialization BEFORE UPDATE OR DELETE ON gw.match_initialization FOR EACH ROW EXECUTE FUNCTION gw.deny_mutation();
CREATE TRIGGER immutable_commands BEFORE UPDATE OR DELETE ON gw.match_commands FOR EACH ROW EXECUTE FUNCTION gw.deny_mutation();
CREATE TRIGGER immutable_events BEFORE UPDATE OR DELETE ON gw.match_events FOR EACH ROW EXECUTE FUNCTION gw.deny_mutation();
REVOKE ALL ON gw.match_initialization FROM PUBLIC;
COMMIT;
