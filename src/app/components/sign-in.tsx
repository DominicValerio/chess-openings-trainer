// src/app/components/sign-in.tsx
import { handleGoogleSignIn, handleSignOut } from "../actions";

export function SignIn() {
  return (
    <form action={handleGoogleSignIn}>
      <button
        type="submit"
        className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold py-2 px-4 rounded-lg border border-slate-200 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
      >
        {/* Simple Google G Icon Graphic */}
        <svg className="h-4 w-4" viewBox="0 0 24 24">
          <path
            fill="#EA4335"
            d="M12 5.04c1.64 0 3.12.56 4.28 1.67l3.2-3.2C17.52 1.58 14.96 1 12 1 7.35 1 3.37 3.67 1.39 7.56l3.78 2.93c.89-2.67 3.39-4.45 6.83-4.45z"
          />
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.44c-.28 1.47-1.11 2.71-2.36 3.55l3.66 2.84c2.14-1.97 3.38-4.88 3.38-8.54z"
          />
          <path
            fill="#FBBC05"
            d="M5.17 14.81c-.23-.69-.36-1.43-.36-2.2s.13-1.51.36-2.2L1.39 7.48C.5 9.29 0 11.31 0 13.43s.5 4.14 1.39 5.95l3.78-2.95z"
          />
          <path
            fill="#34A853"
            d="M12 23c3.24 0 5.97-1.08 7.96-2.91l-3.66-2.84c-1.01.68-2.31 1.09-4.3 1.09-3.44 0-5.94-1.78-6.83-4.45L1.39 16.84C3.37 20.73 7.35 23 12 23z"
          />
        </svg>
        Sign in with Google
      </button>
    </form>
  );
}

export function SignOut() {
  return (
    <form action={handleSignOut}>
      <button
        type="submit"
        className="text-sm font-medium text-slate-400 hover:text-rose-400 transition-colors focus:outline-none"
      >
        Sign Out
      </button>
    </form>
  );
}