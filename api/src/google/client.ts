import { GetParametersCommand, SSMClient } from "@aws-sdk/client-ssm";
import type { GoogleClient } from "./GoogleClient.js";

export const CLIENT_ID_PARAMETER = "/photo-swiper/google/client-id";
export const CLIENT_SECRET_PARAMETER = "/photo-swiper/google/client-secret";

const CACHE_MS = 5 * 60 * 1000;

let cached: Promise<GoogleClient | null> | null = null;
let cachedAt = 0;

async function load(): Promise<GoogleClient | null> {
  if (
    process.env.GOOGLE_CLIENT_ID !== undefined &&
    process.env.GOOGLE_CLIENT_SECRET !== undefined
  ) {
    return {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    };
  }
  const result = await new SSMClient({}).send(
    new GetParametersCommand({
      Names: [CLIENT_ID_PARAMETER, CLIENT_SECRET_PARAMETER],
      WithDecryption: true,
    }),
  );
  const value = (name: string) =>
    result.Parameters?.find((p) => p.Name === name)
      ?.Value?.trim()
      .replace(/^(['"])(.*)\1$/, "$2");
  const clientId = value(CLIENT_ID_PARAMETER);
  const clientSecret = value(CLIENT_SECRET_PARAMETER);
  return clientId === undefined || clientSecret === undefined
    ? null
    : { clientId, clientSecret };
}

export function googleClient(): Promise<GoogleClient | null> {
  if (Date.now() - cachedAt > CACHE_MS) cached = null;
  if (cached === null) cachedAt = Date.now();
  cached ??= load().then(
    (client) => {
      if (client === null) cached = null;
      return client;
    },
    (err: unknown) => {
      cached = null;
      throw err;
    },
  );
  return cached;
}

export function redirectUri(): string {
  return `${process.env.API_ORIGIN ?? ""}/google/callback`;
}
