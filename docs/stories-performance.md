# Stories: fast like WhatsApp

> Roadmap for making stories quick to post and quick to watch. Kept up to date as each phase lands.
> **ملخص:** القصص كانت بطيئة في النشر والمشاهدة. المرحلة الأولى (صور أصغر، نشر في الخلفية، تحميل الفيديو التالي مسبقاً، حفظ القصة على الجهاز 24 ساعة) تصل بتحديث OTA. المرحلة الثانية (CloudFront) جاهزة في الكود وتحتاج إعداد AWS. المرحلة الثالثة (ضغط الفيديو على الجهاز، الرفع بعد إغلاق التطبيق، HLS) تحتاج نسخة تطبيق جديدة 1.8.0.

## Why stories were slow (2026-11-23)

| | Before |
|---|---|
| Photo upload | Full camera size, often 3–5 MB |
| Posting | The composer waited for every byte, then publish |
| Poster and video | Uploaded one after the other |
| Storage | S3 `eu-north-1` (Stockholm), no CDN, so every request crosses Europe |
| Links | Presigned per request: they change every time, so nothing could be cached |
| Phone cache | Memory only: reopening a story downloaded it again |
| Next story | Next photo prefetched; the next **video** started loading only on screen |

**What to watch:**
- Time from «نشر» to the story showing in the tray.
- Time from opening a story to its first frame.
- Spinner frequency between stories.
- Upload size per photo.

## Phase 1: app only (OTA 1.7.0) — status: in PR A

1. **Screen-sized photos.**
   - Before upload, a photo is resized to at most 1080 × 1920 and saved as JPEG 0.8: about 150–400 KB instead of 3–5 MB.
   - A video's poster is shrunk the same way.
   - Code: `features/stories/storyPhotoShrink.ts`.
2. **Post in the background.**
   - The composer closes at once. «قصتك» in the tray shows the % uploaded, then «جاري النشر…».
   - A failed post shows a red ! and «تعذر النشر»; tapping it offers «إعادة المحاولة» or «حذف».
   - Code: `features/stories/storyUploadStore.ts` and `StoryTray`.
   - Limit: it uploads while the app is open (phase 3 removes that).
3. **Poster and video upload together** (`uploadThenPublish`; the retries are unchanged).
4. **The next video buffers ahead.** While a story plays, the next video gets a hidden, muted player that's already loading. The story takes it over when it comes up. Code: `features/stories/storyVideoPreload.ts`.

## Phase 2: cache and CDN — status: app part in PR A; API in PR B (needs AWS)

1. **Kept on the phone for the story's 24 hours** (owner's choice: speed).
   - Photos and posters are saved to disk under a key per story (`story:<id>`), so a fresh signed link still finds the saved file. Videos use the player's cache, capped at 200 MB.
   - At each viewer open, files of expired stories are deleted; an expired video clears the video cache.
   - Code: `features/stories/storyCache.ts`.
2. **CloudFront in front of the story files.** Code in PR B; it's off until it's configured.
   - With CloudFront, files come from an edge near Kuwait and are cached there.
   - Links are signed until the story's own expiry, so a story keeps the **same link for its whole life**. The phone's video cache and the CDN can then reuse it.
   - Without the settings, the API keeps the S3 presigned links as today.

   **AWS setup** (owner, or Claude with your OK and console/CLI access):
   1. CloudFront → *Create distribution*. Origin: the stories bucket (`AWS_S3_BUCKET_NAME`, `eu-north-1`) with **Origin Access Control**. Update the bucket policy as CloudFront suggests.
   2. *Restrict viewer access* → Yes, with a **trusted key group**.
      - Create a key pair locally: `openssl genrsa -out cf.pem 2048 && openssl rsa -pubout -in cf.pem -out cf.pub`.
      - Upload `cf.pub` as a public key and add it to a key group.
   3. Cache policy: cache key = path only (**no** query strings, headers or cookies); TTL min 0, default/max 86400.
   4. Price class: *Use all edge locations* (includes the Middle East).
   5. On the server, add to `apps/api/.env`, then CD:
      ```
      CLOUDFRONT_DOMAIN=dxxxxxxxx.cloudfront.net
      CLOUDFRONT_KEY_PAIR_ID=Kxxxxxxxxxxxxx
      CLOUDFRONT_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n…\n-----END RSA PRIVATE KEY-----"
      ```
   6. Check: a story's `mediaUrl` starts with the CloudFront domain and the same story returns the same link twice.
3. **Optional:** a Middle East bucket for stories (`me-central-1` UAE or `me-south-1` Bahrain). Less needed once CloudFront is on.

## Step 2 (instead of CloudFront for now): stories stored in the UAE — status: switched OFF on 2026-12-03

> **2026-12-03:** AWS reported the UAE region (`me-central-1`) "unable to reliably support customer applications". Hotfix `hotfix/stories-back-to-stockholm` removed the two settings below from `docker-compose.yaml`, so **new stories go to Stockholm** again. Stories already stored in the UAE keep their bucket, so they load again by themselves when the region recovers; until then they fail to open, and they expire within 24 hours anyway. Highlights saved from UAE stories stay unavailable until then. To switch back: put the two settings back and run CD.


AWS declined CloudFront for now (case 179545995100541: the account is too new; it will ask again after a few months of use). Story files move closer to Kuwait instead. Nothing needs approval for this.

- **Region:** Bahrain (`me-south-1`) was chosen first, but it didn't respond at all (console and S3 timed out on 2026-11-24). The **UAE (`me-central-1`)** answers in under a second and is about as close to Kuwait.
- **Each story remembers its bucket** (`Story.mediaBucket` / `mediaRegion`):
  - new stories go to the stories bucket;
  - old stories and highlights keep loading from Stockholm, with no copying;
  - links, file checks, deletes and the daily orphan sweep all use the story's own bucket.
- **Off until configured:** without the two settings below, everything stays in Stockholm as before.

**AWS setup**
1. **Account → AWS Regions → Middle East (UAE) `me-central-1` → Enable.** ✔
2. **S3 → bucket `buyootna-stories-me-central-1` in me-central-1** (Block all public access on, ACLs disabled, versioning off, SSE-S3). ✔ Created 2026-11-24.
   - Management → Lifecycle rule: *abort incomplete multipart uploads after 1 day*.
3. **IAM → the API's user (access key …A6B) → inline policy `buyootna-stories-uae`:**
   - `s3:ListBucket` and `s3:GetBucketLocation` on `arn:aws:s3:::buyootna-stories-me-central-1`;
   - `s3:PutObject`, `s3:GetObject` and `s3:DeleteObject` on `arn:aws:s3:::buyootna-stories-me-central-1/*`.
4. **The two settings** are in `docker-compose.yaml` (the API service's `environment`), so CD applies them:
   ```
   STORIES_S3_BUCKET=buyootna-stories-me-central-1
   STORIES_S3_REGION=me-central-1
   ```
   To go back to Stockholm for new stories, remove them and run CD.
5. **Check:** post a story. Its `mediaUrl` should contain `s3.me-central-1.amazonaws.com`, and an old highlight should still open.

If CloudFront is approved later, its origin should be this UAE bucket.

## Step 3: ready before the tap (OTA 1.7.0) — status: in PR

1. **The next photo is really ready.**
   - The viewer looked for the next photo ahead with `Image.prefetch`. That saves a file by its link, but the viewer reads by story (`story:<id>`), so the head start was never used.
   - It now uses `Image.loadAsync` with the story's key, saved on disk.
   - Code: `features/stories/storyWarmup.ts`.
2. **The tray gets the first 3 rings ready.**
   - As soon as the tray shows, the story each of the first 3 rings opens at (the first unseen; for a video, its poster) is loaded.
   - A tap then shows it at once.
   - Each story is loaded once per app run, and these files are removed at expiry like shown ones.
   - Videos aren't loaded from the tray, to save data; the next video still buffers while a story plays.

## Step 4: in-app camera at 2.5 Mbps (OTA 1.7.0) — status: in PR

- The story camera recorded 720p at the phone's own bitrate (about 6–12 Mbps). It now records 720p at **2.5 Mbps** (`STORY_VIDEO_BITRATE`), about 19 MB a minute.
- iOS applies `videoBitrate` only with a named codec, so recordings use `codec: 'avc1'` (H.264).
- Reels use the same camera without a bitrate, so they are unchanged.
- Gallery videos come in phase 3 (below).

## Phase 3: next app build (1.8.0) — status: compression merged (#822); 1.8.0 build started 2026-11-25

These need new native modules, so a new store build; they can't ship by OTA:
- **On-phone video compression** (approved 2026-11-25; code in PR, ships with the 1.8.0 build):
  - in our own module `modules/story-video-editor`: `trimVideo` gains `videoBitrate`/`audioBitrate`, iOS through AVAssetReader/Writer and Android through Media3 `VideoEncoderSettings`;
  - every gallery video above 3.5 Mbps is re-encoded to 720p at 2.5 Mbps, after «نشر» («جاري التجهيز…» on «قصتك»);
  - on iOS the picker passes the original through, so a video is encoded once;
  - 1.7.0 binaries keep today's behaviour (the `bitrateControl` constant tells them apart).
- **Upload after the app is closed.** `expo-background-task` plus native background `URLSession` / WorkManager uploads, so posting survives leaving the app.
- **Server-side HLS** (AWS MediaConvert, 3 qualities).
  - Instant start and adaptive quality on weak networks.
  - Needs infra and a per-minute cost estimate before approval.
  - Note: on iOS, expo-video can't cache HLS.

**Order:** compression first (biggest upload win), then background upload, then HLS only if needed after measuring.
