# Photo Swiper

Read `CrispyCabot/agent-rules/CLAUDE.md` for the global coding rules. In short: minimal comments (3 lines max), no emojis in files, one TypeScript interface per file, docs written as standalone documentation, update this file and README.md at the end of a task. No tests unless asked (see chrisbridewell-infrastructure PRACTICES.md).

## Google Play

This app is built for Google Play as `dev.chrisbridewell.photoswiper`. It is in Play closed testing (from 2026-12-04); the listing draft is in the monetization repo. Code changes can leave its Play Console entry out of date. When a change touches any of the following, update the matching Play items in the same task:

- Data collected or shared (new fields, analytics or crash SDKs, third-party services, Google scopes), Android permissions, sign-in, or account deletion: the Data safety answers and the shared privacy policy at `https://chrisbridewell.dev/privacy` (`app/src/routes/Privacy.tsx` in CrispyCabot/chrisbridewell-home-website).
- Features, name, icon, look or anything shown in the screenshots: the store listing text, graphics and screenshots.
- Content or who the app is for: the content rating questionnaire and target audience.
- Anything behind sign-in that a Play reviewer must reach: the App access notes for the reviewer test account.
- Paid features or purchases: Google Play Billing rules before anything ships.

The repo-side copies are in CrispyCabot/chrisbridewell-app-monetization: `docs/play-store/photo-swiper.md` (listing, Data safety, App content) and `docs/play-store/privacy-policy.md`. The Play Console itself is only changed by hand by the owner, so end the task by telling the owner exactly which Console page and field to change and the new value, or that nothing in Play needs to change.

Console links and which account owns each console are in the README's "Consoles and accounts" section and in `docs/accounts-and-consoles.md` in CrispyCabot/chrisbridewell-app-monetization. When a console ID, link, owning account or the app's Play status changes, update both. This repo is public, so it names the accounts only as the personal Google account and the Play developer account, never their addresses.

## What it does

A batch is a run of items from oldest to newest. Each item is swiped right (keep), left (marked delete, soft), up (definitely keep, leaves the batch) or down (definitely delete, leaves the batch). Left and right swipes stay in the batch so the previous and next peeks can compare near-duplicates; up and down take the item off the stack. When every item is decided, the review screen lists everything marked or definitely deleted and asks for confirmation. Progress (the cursor after the last item of a finished batch) is saved per source so the next batch continues there. A batch that reaches the newest item ends the lap: the next batch starts at the oldest item again and `laps` goes up.

## Stack

npm workspaces, Node 24, TypeScript strict with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`, zod v4.

- `packages/shared` (`@ps/shared`): settings, progress and stats schemas, `planBatch`, swipe decisions, DynamoDB key helpers, Google constants. The api and app import it from source.
- `api` (`@ps/api`): Hono. `src/lambda.ts` is the API Lambda, `src/dev-server.ts` runs it locally, `src/account/purge.ts` is the account purge Lambda.
- `app` (`@ps/app`): React 19, react-router v8, TanStack Query, idb-keyval. Sign-in is the shared `@chrisbridewell/auth` package from the `auth-v0.2.0` GitHub release tarball.
- `infrastructure` (`@ps/infrastructure`): CDK. Stacks `PhotoSwiper` and `PhotoSwiperBootstrap`, both in us-east-1.

## Auth

The Cognito user pool is shared and owned by `CrispyCabot/chrisbridewell-infrastructure`. This app reads `/core/auth/user-pool-id` from SSM at deploy time and adds its own web client (SRP auth, 365-day refresh). The API verifies access tokens with `aws-jwt-verify`. `app/src/auth/apiToken.ts` holds the current access token for code outside React (sources, the outbox).

## Data model

One table, `PhotoSwiper` (`TABLE_NAME`, retained if the stack goes away, TTL attribute `ttl`). Media never reaches the server's storage; the table only holds settings, progress, totals and the Google connection.

| PK | SK | Item |
|---|---|---|
| `USER#<sub>` | `SETTINGS` | `batchSize` (5 to 500, default 20), `reminderFrequency` (`off`, `daily`, `weekly`, `monthly`), `reminderHour` |
| `USER#<sub>` | `STATS` | totals: `batches`, `reviewed`, `kept`, `removed`, `bytesFreed`, `lastBatchAt` |
| `USER#<sub>` | `PROGRESS#<sourceKey>` | `cursor` (`{ time, id }` of the last finished item, or null), `laps`, `updatedAt` |
| `USER#<sub>` | `GOOGLE` | Google `refreshToken`, cached `accessToken`, `expiresAt`, `connectedAt` |
| `OAUTH_STATE#<state>` | `STATE` | pending Google sign-in for a sub; expires through `ttl` after 15 minutes |

Routes: `GET/PUT /settings`, `GET /progress`, `GET/PUT /progress/:sourceKey`, `POST /progress/:sourceKey/batches` (saves progress and adds a finished batch to the totals), `DELETE /account`, and the Google routes below. The app keeps its own copy of progress and only takes the server's when its `updatedAt` is newer.

## Sources

Everything the swiper shows comes through `SwipeSource` (`app/src/sources/SwipeSource.ts`), so another kind of library (songs, files) is a new source and no swipe code changes. `app/src/sources/registry.ts` lists them; the sample source (SVG tiles, key `sample`) is only registered in dev builds.

- Identity: `key` (the progress key), `name`, `itemNoun`, `groupingGapMs` (gap that splits batches, 10 minutes for photos).
- Access is one of two shapes. `library` (`LibraryAccess.listAfter(cursor, limit)`) lists items oldest first for sources that can read the whole library. `picker` (`PickerAccess`) is for sources where the user picks items in the provider's own UI: `connection`, `connect`, `disconnect`, `start(maxItems)` returning a `PickSession`, `isDone`, `items`.
- Removal is one of two shapes. `remove(items)` deletes through an API (`removalNeedsNetwork` says whether it must wait for a connection). `manualRemoval` (`{ appName, url }`) means no API can delete, so the review screen gives the user a list to delete by hand.
- `fetchMedia(item, 'thumb' | 'full')` returns a `Response` for the media cache. `release(items)` frees anything held for the batch (picker sessions).

`SwipeItem` (shared) is `{ id, kind: 'photo' | 'video', time, title, width, height, bytes, ref }`; `ref` is the source's own handle (a Google base URL, a session id).

## Google Photos

Since March 2025 Google lets apps read only media the user picks in the Google Photos Picker, and no Google API can delete. So the Google source is a picker source with manual removal.

- OAuth is the server-side code flow so it works in the Android WebView. `POST /google/connect` stores an `OAUTH_STATE#` item and returns the consent URL (scope `photospicker.mediaitems.readonly`, offline access, prompt consent). The app opens it with `openExternal` (`@capacitor/browser` on Android, a new tab on the web). Google redirects to `GET /google/callback` on the API, which exchanges the code, stores the refresh token under `USER#<sub>` / `GOOGLE` and redirects to `/google/connected` on the web origin. The pick panel re-checks the connection when the app becomes visible again.
- The client id and secret are read from SSM `/photo-swiper/google/client-id` (String) and `/photo-swiper/google/client-secret` (SecureString), or from `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` locally (`api/src/google/client.ts`, cached 5 minutes). The redirect URI is `${API_ORIGIN}/google/callback`. With neither set, `GET /google/status` reports `configured: false` and the app says Google is not set up.
- `POST /google/token` returns a short-lived access token, refreshing it within 2 minutes of expiry. A refresh Google rejects deletes the connection and returns 409, so the app asks to connect again. `DELETE /google/connection` revokes the token and deletes the item.
- The app calls the Picker API directly from the browser with that token (`app/src/sources/google/googlePhotosSource.ts`): it creates a session with `maxItemCount` (at most 2000), opens `pickerUri` (plus `/autoclose` on the web) in a window opened synchronously from the tap, polls the session until `mediaItemsSet`, reads every page of picked items, then deletes the session when the batch finishes.
- The picker has no date filter, so `PickPanel` tells the user which date to scroll to (the cursor) and roughly how many to tick. After picking, it drops items at or before the cursor, runs `planBatch` on the rest and shows the range it will use, how many picked items wait for the next batch, and a warning when the last items might belong to a burst that continues past the pick. "This reaches my newest photo" marks the batch as ending the lap.
- Media base URLs last 60 minutes and need the bearer token: `=w<W>-h<H>` for photos, `=dv` for video. The batch downloads everything up front, so the 60 minutes only matter while downloading. If a direct fetch fails with a network error (CORS), photos fall back to `GET /google/media?url=` on the API, which only fetches `googleusercontent.com` hosts and refuses responses over 5.5 MB. Full videos have no proxy.
- Removal is manual: the review screen lists the marked items oldest first with their dates, opens Google Photos, and "I've deleted them" finishes the batch. Picked items carry no file size, so `bytesFreed` stays 0 for Google.

## Batching

`planBatch(items, size, gapMs)` in `packages/shared/src/batching.ts` takes the first `size` items, then keeps adding items while the next one is less than `gapMs` after the previous one, so a burst of similar shots is never split. It stops after `MAX_BATCH_OVERFLOW` (200) extra items and reports `needsMore` when it ran out of items before finding a gap. Library sources fetch in pages until the plan is settled and wrap to the oldest item at the end of a lap (`app/src/batch/buildBatch.ts`); a last batch smaller than the batch size is shown as is before the wrap.

## On the device

- State is in IndexedDB through idb-keyval (`app/src/batch/storage.ts`): `batch:<sourceKey>` (the active batch: items, decisions, position, undo stack, stage), `progress:<sourceKey>`, `settings` and `outbox`. A batch survives reloads, going offline and closing the app.
- Media is cached in Cache Storage `photo-swiper-media-v1` under synthetic keys `<origin>/__media/<source>/<id>/<thumb|full>` (`app/src/cache/mediaCache.ts`). Only the active batch is kept; finishing a batch or starting over clears it. The download budget is the smaller of 2 GB and half the free space `navigator.storage.estimate` reports; a batch whose estimate (4 MB a photo, 60 MB a video) is over it is refused before download. Videos over 300 MB are not cached and play from the network. Downloads run 3 at a time and the batch starts once all are in. Settings warn above 100 items with the estimated size. Limits are in `app/src/cache/limits.ts`.
- Offline mode (Settings) is a local flag that stops every network call; the app also treats `navigator.onLine === false` as offline. Settings, progress, finished-batch totals and API removals wait in the outbox (`app/src/offline/`) and `SyncManager` sends them in order when the network is usable (on start, every minute, and when the outbox changes). A 4xx other than 401 drops the entry.
- Reminders: on Android, `@capacitor/local-notifications` schedules one repeating notification (id 1001) daily, weekly on the current weekday, or monthly on the current day of month (capped at 28), at `reminderHour`; tapping it opens `/batch`. It is scheduled with `isExactNotification: false` and `SCHEDULE_EXACT_ALARM` is removed in the manifest, so the app only asks for the notifications permission, never Alarms & reminders, and the reminder fires inexactly. On the web, Home shows a "batch due" banner instead. Starting a batch by hand always works.

## Swiping

`app/src/batch/swiping.ts` holds the pure batch logic (decide, undo, neighbours, result). `SwipeCard` uses pointer events: a horizontal drag past 28% of the width or a vertical drag past 20% of the height decides. `Swiper` shows the previous and next items as peeks, action buttons for each direction, and keys: arrows decide, `,` and `.` move between items, `z` undoes.

## AI assistant connector

`POST /mcp` is a stateless MCP server (`api/src/mcp/`). Tools: `get_progress`, `get_settings`, `update_settings`, `restart_from_oldest`. Swiping and deleting only happen in the app. Each tool calls the Hono app in-process with `app.fetch`, so all rules live in the REST routes.

OAuth is proxied to the shared Cognito hosted domain (`/core/auth/hosted-domain` in SSM): `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, and `/oauth/register|authorize|token|callback`. The `ClaudeConnectorClient` Cognito client's only callback is the API's `/oauth/callback`, which forwards the sign-in to the assistant's redirect URI after checking it against the allow-list in `@chrisbridewell/agent-connect/server`. The stack output `McpConnectorUrl` is the address assistants connect to.

The Settings page's setup panel is `AgentConnectPanel` from `@chrisbridewell/agent-connect` (CrispyCabot/chrisbridewell-infrastructure), installed from an `agent-connect-v<version>` release in `app` and `api`. Setup steps and the redirect allow-list live in that package, so a new assistant is added there. On Android its links open through `openExternal`.

## Android

`app/android` is a Capacitor 8 project (`dev.chrisbridewell.photoswiper`) serving the built SPA from `https://localhost`, which the API's CORS allows alongside the web origin. Plugins: `@capacitor/browser` (Google sign-in and opening Google Photos) and `@capacitor/local-notifications` (reminders). `npm run dev:env` also writes `app/.env.android.local`; `scripts/android.mjs` builds with `vite build --mode android`, runs `cap sync`, then Gradle. Every feature must work in both the website and the app.

CI builds the APK on pull requests; the deploy workflow builds it after deploying with the stack outputs and uploads the `photo-swiper-android` artifact. APKs install over the last one because `app/android/app/build.gradle` signs debug builds with the keystore at `ANDROID_KEYSTORE_PATH` (decoded from the shared `ANDROID_DEBUG_KEYSTORE` secret) and takes `versionCode` from `ANDROID_VERSION_CODE` (run number × 10 + run attempt, so Play never sees the same code twice); `scripts/verify-apk-signing.sh` fails the run if the APK has another signer.

Both workflows also build the release bundle for Google Play (`gradlew bundleRelease`), signed with the keystore decoded from the shared `ANDROID_UPLOAD_KEYSTORE` secret (alias `upload`, password in `ANDROID_UPLOAD_KEYSTORE_PASSWORD`). Without that secret the job signs with a throwaway key and skips the artifact. `scripts/verify-aab-signing.sh` fails the run if the bundle's signer differs. After a deploy the bundle goes to Google Play with `r0adkll/upload-google-play` on the `PLAY_TRACK` track (default `alpha`, closed testing) with status `PLAY_RELEASE_STATUS` (default `completed`, so testers get each merge with no manual rollout). It uses the shared `PLAY_SERVICE_ACCOUNT_JSON` secret and is skipped with a warning when the secret is missing.

## Brand

`brand/src` draws every image as SVG: the logo, the Play icon, feature graphic and phone screenshots (`brand/play`), the Google OAuth logo, the Android launcher icons (adaptive, with a gradient background layer) and splash screens, and the web favicon. `brand/build.sh` regenerates them all and needs `rsvg-convert`. The screenshots are drawn copies of the real screens (`brand/src/screens.mjs`), so update them when those screens change.

## Infrastructure

- `useCustomDomain` in `infrastructure/bin/app.ts` is a two-phase switch: the hosted zone always exists; the ACM certificate and aliases are added only once the zone's NS records are delegated at Namecheap. After switching, add the new API origin's `/google/callback` to the Google OAuth client's redirect URIs.
- The bootstrap stack references the account's existing GitHub OIDC provider and trusts both the plain and immutable-ID subject forms for this repo.
- Tags: `project=photo-swiper`, `environment=prd`, plus a `component` tag per construct.
- The HTTP API stage throttles every route to 20 requests a second (burst 40), across all callers (`API_RATE_LIMIT` and `API_BURST_LIMIT` in `infrastructure/lib/constructs/api.ts`). The API Lambda's reserved concurrency is 5 (`API_RESERVED_CONCURRENCY`), the purge Lambda's 2; the account kill switch in `chrisbridewell-infrastructure` sets them to 0 when it trips. The API Lambda may read only `/photo-swiper/google/*` from SSM.
- Request bodies over 64 KB get 413 `payload_too_large` (`MAX_REQUEST_BODY_BYTES` in `api/src/requestBodyLimit.ts`); every real body is under 1 KB. The `PhotoSwiper` table is capped at 200 read and 100 write request units a second (`TABLE_MAX_READ_REQUEST_UNITS` and `TABLE_MAX_WRITE_REQUEST_UNITS` in `infrastructure/lib/constructs/data.ts`); DynamoDB throttles anything above that instead of billing it.

## Account deletion

One Cognito account signs in to every chrisbridewell.dev app, so deleting it removes the user's data from every app and then the Cognito user. The shared `account-deletion` Lambda and the `DeleteAccountPanel` / `DeleteAccountPage` components live in chrisbridewell-infrastructure.

- `DELETE /account` invokes `account-deletion` synchronously with `{ sub, requestedBy: 'photo-swiper' }`. `{ deleted: true }` returns 204; anything else returns 503 `account_not_deleted`. Tokens issued to the MCP connector get 403.
- `photo-swiper-account-purge` (`api/src/account/purge.ts`) takes `{ sub, email }`, rejects anything that is not a Cognito sub, revokes and deletes the Google connection (a failed revoke is logged and the purge goes on), then deletes the whole `USER#<sub>` partition. It is registered at SSM `/core/account-deletion/purgers/photo-swiper`.
- The app clears its IndexedDB state, outbox and media cache before the call and on sign-out (`app/src/batch/clearLocalData.ts`). Nothing in the user's Google Photos is touched.
- The danger zone is at the bottom of Settings and at `/delete-account` (works signed out).

## Analytics

Google Analytics runs behind an opt-in consent banner from `@chrisbridewell/analytics`
(chrisbridewell-infrastructure `packages/analytics`), wired in `app/src/components/Analytics.tsx`. Nothing
loads and no cookie is set until the user presses Accept, on the website and in
the Android app alike. It is off unless the `GA_MEASUREMENT_ID` Actions variable
is set; the deploy passes it as `VITE_GA_MEASUREMENT_ID` to the website and the
Android build. Only the route patterns in `SCREENS` are logged (`:id` segments, never
a real id); a new route gets added there. The Cookie settings button reopens the
banner so the choice can be changed. The shared privacy policy's "Analytics and
cookies" section covers this app.
