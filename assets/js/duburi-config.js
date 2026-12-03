/* ==========================================================================
   DUBURI — Unified Accounts, Writings, Comments & Admin Studio Configuration
   ==========================================================================
   DUAL-MODE ARCHITECTURE:
   1. Instant Preview Mode (Works out-of-the-box on Netlify Drop & Cloudflare):
      - Unified Sign In & Create Account for Admin, Moderators, Writers & Members.
      - Passwords verified via SHA-256 hash (never stored in plain text).
      - Writings, Users, Roles, Comments, Admin Replies & Bookmarks persist in
        your browser localStorage so you can test every workflow immediately.

   2. Global Production Cloud Mode (Recommended before public launch on duburi.org):
      - Create a free project at https://supabase.com
      - In Authentication -> Providers -> Email:
        * KEEP "Allow new users to sign up" ENABLED (so readers can create accounts).
        * Optional: Turn OFF "Confirm email" if you want instant signup without SMTP.
      - In Authentication -> Users -> Add User:
        * Create your primary admin account matching ADMIN_EMAIL below.
      - Open SQL Editor and run the included SUPABASE-SETUP.sql (update the admin
        email inside the script if you changed ADMIN_EMAIL below).
      - Paste your Supabase Project URL and Anon Key below — the entire site
        automatically switches to real server-side auth, RBAC & global comments!
   ========================================================================== */
window.DUBURI_CONFIG = {
  ADMIN_EMAIL: 'admin@duburi.org',
  ADMIN_NAME: 'Duburi',
  ADMIN_ROLE: 'Founder & Author',
  /* SHA-256 hash of "<lowercase_email>::<password>" for Local Preview Mode */
  ADMIN_PASSWORD_HASH: '4606c56869e3a391d758df69b55d1a5635782d625d39586b3905ab53059c0d44',

  /* Paste your Supabase Project URL & Anon Key below to enable Global Cloud Mode */
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: ''
};
