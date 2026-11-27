CREATE TABLE login_activity (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  signed_in_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX login_activity_user_time ON login_activity (user_id, signed_in_at DESC, id DESC);
CREATE INDEX login_activity_time ON login_activity (signed_in_at);

INSERT INTO login_activity (id, user_id, signed_in_at)
SELECT id, user_id, created_at FROM sessions
WHERE created_at >= now() - interval '90 days';
