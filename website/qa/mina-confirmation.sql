CREATE TABLE IF NOT EXISTS mina_qa_confirmation (
  digest TEXT PRIMARY KEY NOT NULL,
  expires INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('ready','busy','retry','reconcile','used','blocked')),
  lease INTEGER NOT NULL DEFAULT 0,
  owner TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  uncertain INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS mina_qa_confirmation_expiry ON mina_qa_confirmation(expires);
