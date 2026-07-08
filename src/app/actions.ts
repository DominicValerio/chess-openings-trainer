// src/app/actions.ts
"use server";

import { signIn, signOut } from "@/auth";

export async function handleGoogleSignIn() {
  // Redirects the chess player back to the root dashboard once logged in
  await signIn("google", { redirectTo: "/" });
}

export async function handleSignOut() {
  await signOut({ redirectTo: "/" });
}