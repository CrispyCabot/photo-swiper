let current: string | null = null;

export function setApiToken(token: string | null): void {
  current = token;
}

export function apiToken(): string {
  if (current === null) throw new Error('Sign in first.');
  return current;
}
