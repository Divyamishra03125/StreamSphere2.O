-- 1. Align predefined security_questions to the exact 8 supported questions
UPDATE security_questions
SET active = FALSE
WHERE question_text IN (
    'What was the name of your first bicycle?',
    'What was the name of your favourite childhood toy?'
);

UPDATE security_questions
SET question_text = 'What was your childhood best friend''s name?'
WHERE question_text = 'What was the name of your childhood best friend?'
  AND NOT EXISTS (
      SELECT 1 FROM security_questions WHERE question_text = 'What was your childhood best friend''s name?'
  );

INSERT INTO security_questions (question_text, active)
SELECT 'What was your childhood best friend''s name?', TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_questions WHERE question_text = 'What was your childhood best friend''s name?'
);

UPDATE security_questions
SET active = TRUE
WHERE question_text IN (
    'What was your childhood nickname?',
    'What was the name of your first school?',
    'What was the name of your first pet?',
    'What was your childhood best friend''s name?',
    'What was your first teacher''s name?',
    'What was your favourite childhood game?',
    'What was your favourite childhood cartoon?',
    'What was your favourite subject in school?'
);

-- 2. Align password_reset_tokens columns (V15 created table before V20's CREATE TABLE IF NOT EXISTS)
ALTER TABLE password_reset_tokens ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE password_reset_tokens ALTER COLUMN user_id DROP NOT NULL;

-- 3. Safely invalidate any remaining legacy recovery codes and non-security-question open requests
UPDATE user_recovery_codes
SET active = FALSE, used_at = COALESCE(used_at, CURRENT_TIMESTAMP)
WHERE active = TRUE;

UPDATE password_recovery_requests
SET admin_status = 'CANCELLED',
    active_slot_key = NULL,
    cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP),
    rejection_reason = 'Cancelled during migration to security-question recovery.'
WHERE admin_status IN ('PENDING', 'APPROVED')
  AND verification_status <> 'SECURITY_QUESTIONS_VERIFIED';
