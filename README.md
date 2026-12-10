# Photo Swiper

Sort your Google Photos library one batch at a time, oldest first. Swipe right to keep, left to mark for deletion, up for definitely keep and down for definitely delete, with the previous and next photo peeking in so you can compare near-identical shots. At the end of a batch you review everything marked for deletion and confirm it. Photos and videos both show. Batches download to the device, work offline, and pick up where the last one stopped; when you reach your newest photo it starts over from the oldest. A reminder (daily, weekly or monthly) nudges you to do the next batch, and you can start one any time. The same app runs on Android, and an MCP connector lets AI assistants such as Claude, ChatGPT, Grok and Gemini read progress and change settings.

Google only lets apps see photos you pick in its own picker and lets no app delete, so each batch starts with a Google Photos picker step (the app tells you which date to scroll to) and ends with a list to delete by hand in Google Photos.

Hosted at https://photo-swiper.chrisbridewell.dev.

## Layout

```
packages/shared   zod schemas, batch planning, swipe decisions, DynamoDB keys
api               Hono API on AWS Lambda, DynamoDB table PhotoSwiper, Google OAuth, account purge Lambda
app               React + Vite SPA, shared @chrisbridewell/auth sign-in screen
app/android       Android app: the same SPA wrapped with Capacitor
infrastructure    CDK v2: data, api, web (S3 + CloudFront), Cognito client, DNS
brand             logo, Play icon, feature graphic, screenshots, Android launcher icons and splash
```

The swipe screens only talk to a `SwipeSource` (`app/src/sources/SwipeSource.ts`); Google Photos is one source, so other libraries can be added later.

## Development

```bash
npm install
npm run dev:env        # reads PhotoSwiper stack outputs into .env.local files (needs AWS credentials)
npm run dev            # api on :8787, app on :5173
npm run typecheck
npm run build
```

Dev builds also offer a Sample library source that needs no Google account. For Google locally, add `http://localhost:8787/google/callback` to the OAuth client's redirect URIs; the API reads the client from SSM with your AWS credentials, or from `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`.

## Deployment

Pushing to `main` deploys through GitHub Actions (`.github/workflows/deploy.yml`). One-time setup:

1. `npx cdk deploy PhotoSwiperBootstrap` from `infrastructure/` with a local admin identity.
2. Add the repository secrets `AWS_DEPLOY_ROLE_ARN` (the bootstrap output), `ANDROID_DEBUG_KEYSTORE`, `ANDROID_UPLOAD_KEYSTORE` and `ANDROID_UPLOAD_KEYSTORE_PASSWORD` (see Android app below), and the variable `AWS_REGION=us-east-1`.
3. Set up Google (below).
4. After the first deploy, add the `ZoneNameServers` output as NS records for host `photo-swiper` at the registrar, then set `useCustomDomain: true` in `infrastructure/bin/app.ts` and update the Google redirect URI.

## Google setup

1. In Google Cloud Console, create a project (for example `photo-swiper`).
2. APIs & Services, Library: enable the **Photos Picker API**.
3. Google Auth Platform (OAuth consent screen): app name Photo Swiper, user type External, your email as support and developer contact. Under Data access, add the scope `https://www.googleapis.com/auth/photospicker.mediaitems.readonly`. Under Audience, add your Google account as a test user. While the app is in Testing, Google expires the sign-in after 7 days and the app asks you to connect again; publishing the app removes that.
4. Clients, Create client, type Web application. Authorized redirect URI: the `ApiUrl` stack output followed by `/google/callback` (later `https://api.photo-swiper.chrisbridewell.dev/google/callback` once the custom domain is on, plus `http://localhost:8787/google/callback` for local dev).
5. Save the client in SSM (us-east-1):

```bash
aws ssm put-parameter --name /photo-swiper/google/client-id --type String --value "<client id>"
aws ssm put-parameter --name /photo-swiper/google/client-secret --type SecureString --value "<client secret>"
```

No redeploy is needed; the API picks up a changed value within 5 minutes.

## Using it

1. Settings: pick a batch size (default 20) and how often to be reminded.
2. Start a batch, connect Google Photos once, then tap Open the picker. Scroll to the date the app shows and tick about the number of photos it asks for, from there forward.
3. The app shows the date range it will use, downloads the batch, and you swipe.
4. Review: tap Open Google Photos, select the listed photos there and delete them, then tap I've deleted them. The next batch starts after the last photo of this one.

## Android app

The Android app is the web app bundled into a Capacitor shell, talking to the live API. Every deploy of `main` builds a debug APK: download the `photo-swiper-android` artifact from the Deploy run under Actions, unzip it and open `app-debug.apk` on the phone. Updates install over the old app because every APK is signed with the shared keystore in `ANDROID_DEBUG_KEYSTORE`:

```sh
base64 -w0 ~/.android/debug.keystore | clip
```

Every deploy also builds a release Android App Bundle for Google Play, signed with the shared upload key (`ANDROID_UPLOAD_KEYSTORE`, base64 PKCS12, alias `upload`), as the `photo-swiper-android-bundle` artifact; household-manager's README shows how to make the key. An install from Play does not update over an APK from GitHub, so uninstall one before installing the other. With the `PLAY_SERVICE_ACCOUNT_JSON` secret set (and the shared Play service account given release access to Photo Swiper in the Play Console), each deploy also releases the bundle to the closed testing track, rolled out to testers automatically.

To build locally (needs Java 21 and the Android SDK), run `npm run dev:env` once, then `npm run android:apk`, `npm run android:bundle`, `npm run android:run` or `npm run android:studio`.

## AI assistant connector

The Settings page shows a panel with setup steps for Claude, Claude Duet, ChatGPT, Grok, Grok Bot, Gemini, Claude Code, Gemini CLI, Grok Build and VS Code, using the `McpConnectorUrl` stack output (`<api origin>/mcp`). Users sign in with the same account. Assistants can then read progress and totals, change the batch size and reminders, and restart from the oldest photo.

## Account deletion

Delete the account at the bottom of Settings, or at `/delete-account` (which also works signed out). The shared `account-deletion` Lambda runs this app's `photo-swiper-account-purge`, which revokes the Google connection and deletes the account's settings and progress, before removing the shared sign-in. Nothing in Google Photos is touched.

## Consoles and accounts

Which account owns each console, and the same details for every app, are in [accounts-and-consoles.md](https://github.com/CrispyCabot/chrisbridewell-app-monetization/blob/main/docs/accounts-and-consoles.md) in the private chrisbridewell-app-monetization repo. This app's own:

- **Google Play** (Play developer account): package `dev.chrisbridewell.photoswiper`, in closed testing. [Play Console](https://play.google.com/console), [store listing](https://play.google.com/store/apps/details?id=dev.chrisbridewell.photoswiper), [tester opt-in](https://play.google.com/apps/testing/dev.chrisbridewell.photoswiper), [testers group](https://groups.google.com/g/chris-bridewell-app-testers). CI releases with the shared Play service account (`PLAY_SERVICE_ACCOUNT_JSON` secret).
- **Google Cloud** (personal Google account): the project with the Photos Picker API, the consent screen and the web OAuth client ([Google Auth Platform](https://console.cloud.google.com/auth/overview): [Branding](https://console.cloud.google.com/auth/branding), [Audience](https://console.cloud.google.com/auth/audience) for test users, [Clients](https://console.cloud.google.com/auth/clients), [Verification center](https://console.cloud.google.com/auth/verification)). The redirect URI is `https://api.photo-swiper.chrisbridewell.dev/google/callback`; the client ID and secret live in SSM `/photo-swiper/google/client-id` and `/photo-swiper/google/client-secret`. The consent screen is in Testing until Google's OAuth verification passes (not submitted yet); the submission steps are `docs/google-verification/photo-swiper.md` in chrisbridewell-app-monetization.
- **Search Console** (personal Google account): `chrisbridewell.dev` is verified ([property](https://search.google.com/search-console?resource_id=sc-domain:chrisbridewell.dev)), which the OAuth verification needs.
- **Domain**: `photo-swiper.chrisbridewell.dev` and `api.photo-swiper.chrisbridewell.dev`, in this stack's Route 53 hosted zone, delegated from Namecheap by NS records.
- **Listing and policy drafts**: `docs/play-store/photo-swiper.md` in chrisbridewell-app-monetization.
