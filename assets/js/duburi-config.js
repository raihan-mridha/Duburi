/* ==========================================================================
   DUBURI — Editorial Writings & Admin Studio Configuration
   ==========================================================================
   SECURITY ARCHITECTURE:
   1. Out-of-the-box Preview Mode (Works immediately on Netlify Drop & Cloudflare):
      - Locked strictly to ONE authorized admin email below (no public signup).
      - Password is verified against its SHA-256 hash (never stored in plain text).
      - Changes persist in this browser's localStorage so you can test the full
        Admin Dashboard, quick composer, editing, and likes/dislikes immediately.

   2. Global Production Cloud Mode (Recommended before public launch on duburi.org):
      - Create a free project at https://supabase.com
      - Keep "Enable Signups" ON in Authentication -> Providers -> Email so readers can register comment-only accounts (RLS locks all admin actions strictly to ADMIN_EMAIL)
      - Create ONE admin user with your chosen email & password
      - Run the included SUPABASE-SETUP.sql in Supabase SQL Editor (update the
        admin email inside the RLS policy to match ADMIN_EMAIL below)
      - Paste your Project URL and Anon Key below — the entire site will
        automatically switch to real server-side authentication & global cloud
        publishing with zero code changes!
   ========================================================================== */
window.DUBURI_CONFIG = {
  ADMIN_EMAIL: 'admin@duburi.org',
  ADMIN_NAME: 'Duburi Editorial',
  ADMIN_ROLE: 'Founder & Author',
  /* SHA-256 hash of "<lowercase_email>::<password>" for Local Preview Mode */
  ADMIN_PASSWORD_HASH: '4606c56869e3a391d758df69b55d1a5635782d625d39586b3905ab53059c0d44',

  /* Paste your Supabase Project URL & Anon Key below to enable Global Cloud Mode */
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: ''
};
