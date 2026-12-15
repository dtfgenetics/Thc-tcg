-- Destructive rollback: development/disposable database ONLY, never execute on live player data.
BEGIN;
DROP SCHEMA gw CASCADE;
COMMIT;
