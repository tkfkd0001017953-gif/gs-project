-- Neon SQL Editor에서 직접 실행하거나, /api/guestbook 첫 호출 시 자동 생성됩니다.

CREATE TABLE IF NOT EXISTS guestbook (
  id BIGSERIAL PRIMARY KEY,
  nickname VARCHAR(15) NOT NULL DEFAULT '익명의 모몽가',
  message VARCHAR(200) NOT NULL,
  pin_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE guestbook
  ADD COLUMN IF NOT EXISTS pin_hash TEXT;

CREATE INDEX IF NOT EXISTS guestbook_created_at_idx
  ON guestbook (created_at DESC);
