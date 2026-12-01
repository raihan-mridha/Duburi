DUBURI (duburi.org) — v41.7 ADMIN PROFILE, CATEGORIES, COMMENTS & SOCIAL SHARING
================================================================================
Motto: "From the surface to the depth."

HOW TO DEPLOY VIA GITHUB -> CLOUDFLARE PAGES / WORKERS:
1. Extract "duburi-cloudflare-pages-v41.7.zip" into your GitHub repository root
   (index.html stays at the root, and /functions/ sits beside index.html).
2. Commit & push to GitHub. Cloudflare Pages auto-deploys both the static site
   and the edge Open Graph social-preview functions inside /functions/.
3. Optional (for Global Cloud Sync & Multi-Device Comments):
   - In Supabase -> Authentication -> Providers -> Email: keep "Enable Signups" ON
     so readers can create comment-only accounts (RLS locks ALL admin writes strictly
     to your admin email).
   - Run the updated SUPABASE-SETUP.sql in the Supabase SQL Editor.
   - Add your SUPABASE_URL & SUPABASE_ANON_KEY in assets/js/duburi-config.js AND
     (for dynamic social preview images on newly published writings) in Cloudflare
     Pages -> Settings -> Environment Variables.

WHAT IS NEW IN v41.7:
- Admin Profile & Clean Cover:
  * Removed email from the Admin Writing Room hero cover (name only + Edit Name button).
  * Replaced the plain "D" icon with the official Duburi Logo badge on the cover,
    quick composer, and Admin comment replies.
  * Added an Admin Display Name (Username) editor in Profile, Categories & Sync.
  * Restored exact deep ocean blue-teal fidelity on the cover wall & teal book while
    keeping brighter warm orange lighting, crisp rich left books, ivory paper, and a
    subtle warm orange lantern glow.
- Custom Writing Categories:
  * Manage your custom category set in Admin Settings (add/remove/restore defaults)
    or add new custom categories inline while composing a writing.
- Reader Login & Strictly Moderated Comments:
  * Separate comment-only Reader Account system (Sign Up / Sign In / Sign Out) on every
    writing page — completely isolated from Admin Studio.
  * Every writing now has a Comments section with strict reply rules (enforced in UI,
    JS, and Supabase RLS):
      - Readers can comment on writings.
      - Admin can reply to any reader comment.
      - Readers CANNOT reply to or comment between each other.
      - Readers can ONLY reply directly to the Admin.
  * Added a "Reader Comments" tab in Admin Studio to view and reply across all writings.
- Rich Social Media Sharing & Main-Image Previews:
  * Added a Share button to every writing card and reader page with a live social
    preview modal (showing the writing's main cover image), Copy Link, WhatsApp,
    Facebook, X, Telegram, LinkedIn, Email, and Native Device Share.
  * Added a crisp 1200x630 Open Graph preview image (`assets/img/og-writing-cover.jpg`),
    full og:* / twitter:* meta tags, and Cloudflare Pages Functions (`functions/writing.html.js`,
    `functions/writing.js`, `functions/api/og-image.js`) for edge-rendered per-article
    social previews.
