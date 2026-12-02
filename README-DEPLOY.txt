DUBURI (https://beta.duburi.org) — CLOUDFLARE WORKERS DEPLOYMENT GUIDE
========================================================================
Repository : github.com/raihan-mridha/Duburi (main branch)
Worker Name: duburi
Account ID : 4e6f7b123ac8d593d44c63b326e9fc27
Launch URL : https://beta.duburi.org (main domain https://duburi.org later)

PRE-CONFIGURED BINDINGS (wrangler.jsonc):
- D1 Database: binding = DB, database_name = duburi-db, database_id = 85e9fd2b-d467-4e8a-a2fa-d7d80d29341d
- R2 Bucket  : binding = MEDIA_BUCKET, bucket_name = duburi-media (keep R2 Public Development URL disabled)
- Workers AI : binding = AI
- Assets     : directory = "." (non-public files excluded automatically via .assetsignore)

PODCAST AUDIO STREAMING:
- Upload podcast audio (.mp3, .m4a, .aac, .ogg, .wav, .webm, .flac) into your R2 bucket "duburi-media"
  (recommended folder: podcasts/episode-1.mp3 or audio/episode-1.mp3).
- Public stream URL: https://beta.duburi.org/api/audio/<key>
  (Example: https://beta.duburi.org/api/audio/podcasts/episode-1.mp3)
- Supports HTTP Range requests (206 Partial Content) for smooth seeking on desktop & mobile browsers.
- Episode list endpoint: https://beta.duburi.org/api/audio (automatically populates the Podcast section on studio.html).

GITHUB -> CLOUDFLARE WORKERS DEPLOY STEPS:
1. Extract this ZIP and upload all files (including hidden .assetsignore & .gitignore) to raihan-mridha/Duburi (main branch).
2. In Cloudflare Dashboard -> Workers & Pages -> duburi -> Settings -> Variables & Secrets:
   Add Secret: ADMIN_API_TOKEN = <your chosen strong admin secret token>
3. In Cloudflare Dashboard -> Workers & Pages -> duburi -> Settings -> Domains & Routes:
   Connect Custom Domain: beta.duburi.org
4. Optional: Initialize D1 books seed manually via Wrangler if needed (src/index.js also auto-creates all tables on first API hit):
   npx wrangler d1 execute duburi-db --remote --file=D1-BOOKS-SCHEMA.sql
