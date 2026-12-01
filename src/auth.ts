// src/auth.ts
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { Pool } from "pg";
import PostgresAdapter from "@auth/pg-adapter";

// 1. Initialize a PostgreSQL connection pool with a fallback search path
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,                 
  idleTimeoutMillis: 30000, 
  // THIS MAGIC LINE forces the database driver to search the 'auth' schema first
  options: "-c search_path=auth,public", 
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  // 2. Link the adapter back to the custom pool instance
  adapter: PostgresAdapter(pool),
  
  // 3. Configure Google OAuth as the login provider
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  
  // 4. Intercept the session token to attach the User's database UUID
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id; 
      }
      return session;
    },
  },
});