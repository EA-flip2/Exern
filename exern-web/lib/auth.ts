export const AUTH_ENABLED = process.env.NEXT_PUBLIC_AUTH_ENABLED === "true";

export const AUTH_UNAVAILABLE_MESSAGE =
  "Accounts are opening soon. Your card is saved on this device, so you can come back and publish it.";

export type AuthResult = {
  ok: boolean;
  code: "ok" | "not_available" | "invalid";
  message: string;
};

function unavailable(): AuthResult {
  return { ok: false, code: "not_available", message: AUTH_UNAVAILABLE_MESSAGE };
}

export type SignUpInput = {
  contact: string;
  password: string;
  consent: boolean;
};

export type LogInInput = {
  contact: string;
  password: string;
};

/** Fill this in when Supabase auth is switched on. */
export async function signUp(_input: SignUpInput): Promise<AuthResult> {
  return unavailable();
}

/** Fill this in when Supabase auth is switched on. */
export async function logIn(_input: LogInInput): Promise<AuthResult> {
  return unavailable();
}

/** Fill this in when Supabase auth is switched on. */
export async function logInWithGoogle(): Promise<AuthResult> {
  return unavailable();
}

/** Fill this in when Supabase auth is switched on. */
export async function requestPasswordReset(_contact: string): Promise<AuthResult> {
  return unavailable();
}

/** Fill this in when Supabase auth is switched on. */
export async function logOut(): Promise<AuthResult> {
  return unavailable();
}
