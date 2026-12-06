-- Optimistic concurrency for Map Studio saves: every save must present the
-- version it loaded; a stale version is rejected with 409 instead of overwriting.
ALTER TABLE projects ADD COLUMN IF NOT EXISTS canvas_version INTEGER NOT NULL DEFAULT 0;
