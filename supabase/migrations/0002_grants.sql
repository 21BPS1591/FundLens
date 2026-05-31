-- ============================================================
-- FundLens — grants + schema reload
-- Fixes PostgREST PGRST205 "Could not find the table in the schema cache":
-- PostgREST only exposes objects the API roles can access. The app's service
-- client and the Python pipeline use the `service_role`, so it needs full
-- access to every table/sequence in `public`.
--
-- Security: only `service_role` (the trusted, server-side, RLS-bypassing role)
-- is granted table access here. `anon`/`authenticated` get schema USAGE only —
-- public reads go through the server-side service client, and the RLS-protected
-- user tables (watchlists, lists) get their per-role grants in the Phase 2 auth
-- work. This keeps core fund data non-writable by the public anon key.
-- ============================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Cover tables/sequences created in the future, too.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;

-- Rebuild PostgREST's schema cache so the grants take effect immediately.
NOTIFY pgrst, 'reload schema';
