-- Additive migration. Only the server role accesses this schema.
CREATE SCHEMA IF NOT EXISTS ascend;
REVOKE ALL ON SCHEMA ascend FROM PUBLIC;

CREATE TABLE IF NOT EXISTS ascend.workspaces (
  owner_id text PRIMARY KEY,
  revision integer NOT NULL CHECK (revision > 0),
  snapshot json NOT NULL CHECK (json_typeof(snapshot) = 'object' AND snapshot->>'app' = 'ascend'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON ascend.workspaces FROM PUBLIC;
ALTER TABLE ascend.workspaces ENABLE ROW LEVEL SECURITY;
