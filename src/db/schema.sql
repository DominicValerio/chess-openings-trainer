-- ==========================================
-- 1. CLEAN SLATE: DROP EXISTING TABLES
-- ==========================================
DROP TABLE IF EXISTS user_line_progress CASCADE;
DROP TABLE IF EXISTS repertoire_lines CASCADE;
DROP TABLE IF EXISTS repertoires CASCADE;
DROP TABLE IF EXISTS accounts CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS verification_token CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ==========================================
-- 2. AUTH.JS CORE & USER SCHEMA
-- ==========================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT,
    email TEXT UNIQUE NOT NULL,
    "emailVerified" TIMESTAMPTZ,
    image TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE accounts (
    id SERIAL PRIMARY KEY,
    "userId" UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    provider TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    refresh_token TEXT,
    access_token TEXT,
    expires_at INTEGER,
    token_type TEXT,
    scope TEXT,
    id_token TEXT,
    session_state TEXT
);

CREATE TABLE sessions (
    id SERIAL PRIMARY KEY,
    "userId" UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires TIMESTAMPTZ NOT NULL,
    "sessionToken" TEXT NOT NULL UNIQUE
);

CREATE TABLE verification_token (
    identifier TEXT NOT NULL,
    expires TIMESTAMPTZ NOT NULL,
    token TEXT NOT NULL,
    PRIMARY KEY (identifier, token)
);

-- ==========================================
-- 3. REPERTOIRE & LINE-BASED SCHEMA
-- ==========================================

-- Repertoires Table (The "Folder" for your lines)
CREATE TABLE repertoires (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('WHITE', 'BLACK')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Repertoire Lines Table (The "Flashcard" sequence)
CREATE TABLE repertoire_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repertoire_id UUID NOT NULL REFERENCES repertoires(id) ON DELETE CASCADE,
    line_name TEXT, 
    
    -- Changed to JSONB to store objects matching your new frontend structure:
    -- [{"san": "e4", "fen": "...", "commentary": "..."}, ...]
    moves JSONB NOT NULL, 
    
    initial_fen TEXT NOT NULL DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- FSRS SRS Progress Table (Tracking memory for the whole line)
CREATE TABLE user_line_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    line_id UUID NOT NULL REFERENCES repertoire_lines(id) ON DELETE CASCADE,
    
    -- FSRS Parameters
    stability REAL DEFAULT 0.0,
    difficulty REAL DEFAULT 0.0,
    elapsed_days INTEGER DEFAULT 0,
    scheduled_days INTEGER DEFAULT 0,
    state INTEGER DEFAULT 0, -- 0=New, 1=Learning, 2=Review
    due TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE (user_id, line_id)
);

-- ==========================================
-- 4. PERFORMANCE INDEXES
-- ==========================================
CREATE INDEX idx_repertoire_lines_repertoire_id ON repertoire_lines(repertoire_id);
CREATE INDEX idx_user_line_due ON user_line_progress(user_id, due);