// src/types/next-auth.d.ts
import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  /**
    * Returned by `auth()` or `useSession()` and passed as a prop to components
    */
  interface Session {
    user: {
      /** The user's secure database UUID. */
      id: string;
    } & DefaultSession["user"];
  }
}