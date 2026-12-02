DUBURI (duburi.org) — v45 BILINGUAL WRITINGS + SERIES GROUPING + ACCOUNTS & RBAC
================================================================================
Motto: "From the surface to the depth."

HOW TO DEPLOY ON CLOUDFLARE PAGES / NETLIFY:
1. Upload "duburi-cloudflare-pages-v45.zip" directly (index.html is at the root).
2. Click Deploy and hard-refresh your site.

WHAT IS NEW IN v45:
1. Manual Bilingual Support (English & বাংলা on the Same Writing):
   - In Editorial Studio (`admin.html` -> Compose Studio) or Quick Composer (`writings.html`):
     * Pick the writing's Primary Language (`English` or `বাংলা`).
     * Toggle "Attach 2nd Language" to write the manual second-language Title, Preview, and Full Writing (with its own formatting toolbar & word stats).
     * Live Preview includes an instant `English | বাংলা` switcher so you can review both editions before publishing.
   - While reading (`writing.html`), readers see a clean `English | বাংলা` switcher whenever both editions are attached and can switch instantaneously without losing their place (works in Light/Dark mode and preserves language across Series parts).
2. Series / Multi-Part Grouping:
   - Writers can attach any post to a Series (`Series Name` with auto-suggest of existing series, `Part Number` auto-suggested, and optional `Total Parts`).
   - Readers automatically see `"Part X of Y"` (or `"পর্ব ১ / ২"` in Bangla), a collapsible "All parts in this series" Table of Contents, and smooth Previous / Next Part cards at the bottom of each piece.
   - The Writings page displays a "Multi-Part Series" strip and clickable Series chips on cards so readers can view any series in exact Part 1 -> Part N order.
3. Supabase Cloud Database Update:
   - If you already ran v44's `SUPABASE-SETUP.sql`, simply re-run the updated v45 `SUPABASE-SETUP.sql` in Supabase SQL Editor — it uses `ADD COLUMN IF NOT EXISTS` safely so zero data is lost.
