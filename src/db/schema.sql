-- ==========================================
-- 1. CLEAN SLATE & SCHEMA INITIALIZATION
-- ==========================================

-- Create the auth schema if it does not exist
CREATE SCHEMA IF NOT EXISTS auth;

-- Drop dependent public tables
DROP TABLE IF EXISTS public.repertoire_favorites CASCADE;
DROP TABLE IF EXISTS public.repertoire_likes CASCADE;
DROP TABLE IF EXISTS public.user_srs_data CASCADE;
DROP TABLE IF EXISTS public.repertoire_lines CASCADE;
DROP TABLE IF EXISTS public.repertoires CASCADE;

-- Drop dependent auth tables
DROP TABLE IF EXISTS auth.accounts CASCADE;
DROP TABLE IF EXISTS auth.sessions CASCADE;
DROP TABLE IF EXISTS auth.verification_token CASCADE;
DROP TABLE IF EXISTS auth.users CASCADE;

-- ==========================================
-- 2. AUTH SCHEMA (Identity & Sessions)
-- ==========================================

CREATE TABLE auth.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT,
    email TEXT UNIQUE NOT NULL,
    "emailVerified" TIMESTAMPTZ,
    image TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE auth.accounts (
    id SERIAL PRIMARY KEY,
    "userId" UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE auth.sessions (
    id SERIAL PRIMARY KEY,
    "userId" UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    expires TIMESTAMPTZ NOT NULL,
    "sessionToken" TEXT NOT NULL UNIQUE
);

CREATE TABLE auth.verification_token (
    identifier TEXT NOT NULL,
    expires TIMESTAMPTZ NOT NULL,
    token TEXT NOT NULL,
    PRIMARY KEY (identifier, token)
);

-- ==========================================
-- 3. PUBLIC SCHEMA (Chess & Spacing Domain)
-- ==========================================

-- Repertoires Table (The structural folder)
CREATE TABLE public.repertoires (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('WHITE', 'BLACK')),
    visibility VARCHAR(10) NOT NULL DEFAULT 'PRIVATE' CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Repertoire Lines Table (Ordered sequences)
CREATE TABLE public.repertoire_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repertoire_id UUID NOT NULL REFERENCES public.repertoires(id) ON DELETE CASCADE,
    line_name TEXT, 
    moves JSONB NOT NULL, 
    initial_fen TEXT NOT NULL DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Unified memory history.
CREATE TABLE public.user_srs_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    fen TEXT NOT NULL,
    correct_move_san VARCHAR(10) NOT NULL,

    -- HLR Feature Metrics
    count_correct INTEGER DEFAULT 0,
    count_wrong INTEGER DEFAULT 0,
    difficulty REAL DEFAULT 0.5,

    -- Dynamic Scheduling Windows
    last_review TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    half_life REAL DEFAULT 1.0,  
    next_review TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    UNIQUE (user_id, fen, correct_move_san)
);

-- ==========================================
-- 4. ENGAGEMENT & SOCIAL INTERACTION TABLES
-- ==========================================

-- Tracks unique user likes on a repertoire
CREATE TABLE public.repertoire_likes (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    repertoire_id UUID NOT NULL REFERENCES public.repertoires(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (user_id, repertoire_id)
);

-- Tracks user personal bookmarks/favorites
CREATE TABLE public.repertoire_favorites (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    repertoire_id UUID NOT NULL REFERENCES public.repertoires(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (user_id, repertoire_id)
);

-- ==========================================
-- 5. PERFORMANCE INDEXES
-- ==========================================
CREATE INDEX idx_repertoire_lines_repertoire_id ON public.repertoire_lines(repertoire_id);
CREATE INDEX idx_repertoire_lines_moves_gin ON public.repertoire_lines USING gin(moves);
CREATE INDEX idx_user_srs_query ON public.user_srs_data(user_id, next_review);

-- Optimized lookups for community explore feeds and visibility parsing
CREATE INDEX idx_repertoires_visibility ON public.repertoires(visibility);
CREATE INDEX idx_repertoire_likes_count ON public.repertoire_likes(repertoire_id);
CREATE INDEX idx_repertoire_favorites_user ON public.repertoire_favorites(user_id);