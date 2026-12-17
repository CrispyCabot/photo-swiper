import { ConsentBanner, startGoogleAnalytics, useScreenViews } from '@chrisbridewell/analytics';
import { useLocation } from 'react-router';
import { APP_NAME } from '../account/deleteAccount.js';
import { PRIVACY_POLICY_URL } from '../config.js';
import { openExternal } from '../native.js';

const measurementId: string | undefined = import.meta.env.VITE_GA_MEASUREMENT_ID;
if (measurementId) startGoogleAnalytics(measurementId);

export const analyticsBuiltIn = Boolean(measurementId);

const SCREENS = ['/', '/sign-in', '/delete-account', '/google/connected', '/batch', '/settings'] as const;

export function Analytics() {
  useScreenViews(useLocation().pathname, SCREENS);
  return analyticsBuiltIn ? (
    <ConsentBanner
      appName={APP_NAME}
      privacyUrl={`${PRIVACY_POLICY_URL}#analytics`}
      openLink={(url) => void openExternal(url)}
    />
  ) : null;
}
