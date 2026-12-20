-- Disposable DB regression fixtures; no real card, user, or release is seeded.
BEGIN;
SET LOCAL search_path=gw,pg_catalog;
INSERT INTO profiles(user_id,display_name) VALUES('fixture-a','Player A'),('fixture-b','Player B');
INSERT INTO catalog_releases(release_id,rules_hash,catalog_hash) VALUES('fixture',repeat('a',64),repeat('b',64));
INSERT INTO card_definitions SELECT 'C'||i FROM generate_series(1,30) i;
INSERT INTO release_cards SELECT 'fixture','C'||i,CASE WHEN i<=15 THEN 'Strain' ELSE 'Equipment' END,false,'fixture-v1','{}'::jsonb FROM generate_series(1,30) i;
INSERT INTO card_editions SELECT 'E'||i,'C'||i,repeat('c',64),i::text FROM generate_series(1,30) i;
INSERT INTO card_editions VALUES('ALT1','C1',repeat('d',64),'1-alt');
INSERT INTO release_editions SELECT 'fixture',edition_id,gameplay_id FROM card_editions;
INSERT INTO starter_templates VALUES('fixture','fixture-starter');
INSERT INTO starter_entries SELECT 'fixture','fixture-starter','E'||i,1 FROM generate_series(1,30) i;
UPDATE catalog_releases SET state='playtest',sealed_at=now() WHERE release_id='fixture';
DO $$
DECLARE entries jsonb; duplicate_gameplay jsonb; unowned jsonb; r int;
BEGIN
 SELECT jsonb_agg(jsonb_build_object('edition_id','E'||i,'quantity',1)) INTO entries FROM generate_series(1,30) i;
 IF NOT grant_starter('fixture-a','fixture','fixture-starter') THEN RAISE EXCEPTION 'first grant failed'; END IF;
 IF grant_starter('fixture-a','fixture','fixture-starter') THEN RAISE EXCEPTION 'retry duplicated'; END IF;
 IF (SELECT sum(quantity) FROM inventory WHERE user_id='fixture-a')<>30 OR (SELECT count(*) FROM inventory_ledger)<>30 THEN RAISE EXCEPTION 'ledger mismatch'; END IF;
 BEGIN PERFORM grant_starter('fixture-a','fixture','different'); RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'STARTER_ALREADY_CHOSEN' THEN RAISE; END IF; END;
 r:=save_deck('fixture-a','deck-a','fixture','Deck',0,entries); IF r<>1 THEN RAISE EXCEPTION 'revision'; END IF;
 r:=save_deck('fixture-a','deck-a','fixture','Renamed',1,entries); IF r<>2 THEN RAISE EXCEPTION 'revision'; END IF;
 BEGIN PERFORM save_deck('fixture-a','deck-a','fixture','Wrong',1,entries); RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'STALE_REVISION' THEN RAISE; END IF; END;
 BEGIN PERFORM save_deck('fixture-b','deck-a','fixture','Wrong owner',2,entries); RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'DECK_UNAVAILABLE' THEN RAISE; END IF; END;
 BEGIN PERFORM save_deck('fixture-b','deck-b','fixture','No cards',0,entries); RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'NOT_OWNED' THEN RAISE; END IF; END;
 SELECT jsonb_agg(jsonb_build_object('edition_id',CASE WHEN i=1 THEN 'ALT1' ELSE 'E'||i END,'quantity',1)) INTO unowned FROM generate_series(1,30) i;
 BEGIN PERFORM save_deck('fixture-a','deck-a','fixture','Unowned edition',2,unowned); RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'NOT_OWNED' THEN RAISE; END IF; END;
 SELECT jsonb_agg(jsonb_build_object('edition_id',CASE WHEN i=2 THEN 'ALT1' ELSE 'E'||i END,'quantity',CASE WHEN i=1 THEN 2 ELSE 1 END)) INTO duplicate_gameplay FROM generate_series(1,29) i;
 BEGIN PERFORM validate_deck('fixture-a','fixture',duplicate_gameplay,false); RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'COPY_LIMIT' THEN RAISE; END IF; END;
 BEGIN UPDATE release_cards SET effect_version='changed' WHERE release_id='fixture'; RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'RELEASE_SEALED' THEN RAISE; END IF; END;
 BEGIN UPDATE card_editions SET art_hash=repeat('e',64) WHERE edition_id='E1'; RAISE EXCEPTION 'unexpected success'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'IMMUTABLE_RECORD' THEN RAISE; END IF; END;
 IF (SELECT revision FROM decks WHERE deck_id='deck-a')<>2 OR (SELECT sum(quantity) FROM deck_entries WHERE deck_id='deck-a')<>30 THEN RAISE EXCEPTION 'failed save mutated deck'; END IF;
END $$;
-- Verify arbitrary DB users cannot read even a profile or invoke mutation routines.
CREATE ROLE gw_fixture_untrusted NOLOGIN;
DO $$ BEGIN
 IF has_schema_privilege('gw_fixture_untrusted','gw','USAGE') OR has_table_privilege('gw_fixture_untrusted','gw.profiles','SELECT') OR has_function_privilege('gw_fixture_untrusted','gw.grant_starter(text,text,text)','EXECUTE') THEN RAISE EXCEPTION 'unexpected PUBLIC privilege'; END IF;
END $$;
ROLLBACK;
