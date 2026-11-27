CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  phone_e164 text NOT NULL UNIQUE CHECK (phone_e164 ~ '^[+]91[6-9][0-9]{9}$'),
  created_at timestamptz NOT NULL DEFAULT now(), last_verified_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_digest bytea NOT NULL UNIQUE CHECK (octet_length(token_digest) = 32),
  created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
  revoked_at timestamptz, CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS otp_challenges (
  id uuid PRIMARY KEY, token_digest bytea NOT NULL UNIQUE CHECK (octet_length(token_digest) = 32),
  phone_e164 text NOT NULL CHECK (phone_e164 ~ '^[+]91[6-9][0-9]{9}$'),
  provider_sid text, state text NOT NULL CHECK (state IN ('starting','pending','closed')),
  created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, closed_at timestamptz,
  lease_id uuid, lease_until timestamptz,
  check_count smallint NOT NULL DEFAULT 0 CHECK (check_count BETWEEN 0 AND 5),
  CHECK (expires_at > created_at), CHECK (state <> 'pending' OR provider_sid IS NOT NULL),
  CHECK ((state = 'closed') = (closed_at IS NOT NULL)),
  CHECK ((lease_id IS NULL) = (lease_until IS NULL))
);
CREATE INDEX IF NOT EXISTS challenges_expiry ON otp_challenges(expires_at);
CREATE TABLE IF NOT EXISTS otp_events (
  id uuid PRIMARY KEY, event_type text NOT NULL CHECK (event_type IN ('send','check')),
  phone_scope bytea NOT NULL CHECK (octet_length(phone_scope) = 32),
  ip_scope bytea NOT NULL CHECK (octet_length(ip_scope) = 32),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS otp_phone_events ON otp_events(event_type, phone_scope, created_at);
CREATE INDEX IF NOT EXISTS otp_ip_events ON otp_events(event_type, ip_scope, created_at);
CREATE INDEX IF NOT EXISTS otp_event_age ON otp_events(created_at);
