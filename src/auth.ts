// src/auth.ts
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { Pool } from "pg";
import PostgresAdapter from "@auth/pg-adapter";

// 1. Initialize a PostgreSQL connection pool for Auth.js to manage its sessions
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,                 // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  // 2. Link Auth.js to your Postgres database using the official adapter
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
        // Injects the actual Postgres UUID ('users.id') into the active web session
        session.user.id = user.id; 
      }
      return session;
    },
  },
});