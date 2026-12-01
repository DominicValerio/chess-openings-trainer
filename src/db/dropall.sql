


-- ============================================================================
-- CLEAR ALL ARTIFACTS FROM PUBLIC AND AUTH SCHEMAS
-- ============================================================================

DROP SCHEMA IF EXISTS auth CASCADE;
DROP SCHEMA IF EXISTS public CASCADE;

CREATE SCHEMA public;
CREATE SCHEMA auth;

-- 4. Restore default permissions to public schema
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;