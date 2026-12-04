/** PhotoSwiper: USER#<sub> (SETTINGS | STATS | GOOGLE | PROGRESS#<sourceKey>), OAUTH_STATE#<state> (STATE, ttl) */
export const SETTINGS = 'SETTINGS';
export const STATS = 'STATS';
export const PROGRESS_SK_PREFIX = 'PROGRESS#';

export const userPk = (sub: string): string => `USER#${sub}`;
export const progressSk = (sourceKey: string): string => `${PROGRESS_SK_PREFIX}${sourceKey}`;
export const GOOGLE_CONNECTION = 'GOOGLE';
export const oauthStatePk = (state: string): string => `OAUTH_STATE#${state}`;
