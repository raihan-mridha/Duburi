# Duburi Coding & Deployment Rules

Always read and follow these rules before modifying any file in the Duburi codebase:

1. **Replace, Never Append:** Modify or replace existing CSS/JS rules in place—never append duplicate override blocks at the bottom of files.
2. **Zero Manual SQL & No Legacy Services:** Never create `.sql` files or reference Supabase. Gate any D1 schema change behind `site_settings.schema_version` inside `ensureSchema(db)` in `src/index.js`.
3. **Media Always Uses R2 (`/media/*`):** Never store Base64 `data:image` or audio strings in D1 on live domains, and always wire image/audio fields into R2 diff-delete on update/delete and `collectAllActiveD1MediaKeys()`.
4. **Keep Bundles Lightweight & Page-Scoped:** Do not load heavy page-specific scripts on unrelated pages, defer non-critical fetches until a tab/modal opens, and avoid `transition: all` or nested `backdrop-filter` layers inside scrolling grids.
5. **Clean GitHub ZIP:** Always exclude `node_modules` and `.wrangler`, bump the `?v=` asset cache-buster across all HTML files, and verify balanced delimiters and D1 `.bind()` counts before packaging.
