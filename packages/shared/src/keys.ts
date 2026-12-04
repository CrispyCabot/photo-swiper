/** PhotoSwiper: USER#<sub> (SETTINGS | STATS | PROGRESS#<sourceKey>) */
export const SETTINGS = 'SETTINGS';
export const STATS = 'STATS';
export const PROGRESS_SK_PREFIX = 'PROGRESS#';

export const userPk = (sub: string): string => `USER#${sub}`;
export const progressSk = (sourceKey: string): string => `${PROGRESS_SK_PREFIX}${sourceKey}`;
