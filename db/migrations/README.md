# Database changes (migrations)

`db/schema.sql` is the full, up-to-date database. Use it once when setting up a new Supabase project.

Every later change to the database gets its own numbered file here, e.g. `001_hidden_sections.sql`, `002_...sql`.

## When a new file appears here
1. Open Supabase → **SQL Editor** → **New query**.
2. Paste the new file and click **Run**. Run files in number order. Every file is safe to run twice.
3. Restart the hub.

If you forget, the hub tells you: at startup it prints `⚠ Database update needed: ... paste db/migrations/00X_....sql`, and signed-in users see "The database needs an update" instead of a silent failure.

## When you (or Claude) change the database
1. Add a new file with the next number. Write it so it can run twice (`add column if not exists`, `create table if not exists`, ...).
2. Put the same change in `db/schema.sql`, so new setups get everything in one go.
3. Add the file to `MIGRATIONS` in `lib/db.js` (table and column names), so the startup check knows about it.
