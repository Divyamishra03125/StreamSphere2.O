ALTER TABLE password_recovery_requests ADD COLUMN IF NOT EXISTS active_slot_key VARCHAR(64);

UPDATE password_recovery_requests r
SET admin_status = 'EXPIRED', active_slot_key = NULL
WHERE r.admin_status IN ('PENDING', 'APPROVED')
  AND r.id NOT IN (
      SELECT MAX(sub.id)
      FROM password_recovery_requests sub
      WHERE sub.admin_status IN ('PENDING', 'APPROVED')
      GROUP BY sub.user_id
  );

UPDATE password_recovery_requests
SET active_slot_key = CONCAT('USER-', user_id)
WHERE admin_status IN ('PENDING', 'APPROVED')
  AND active_slot_key IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_recovery_active_slot
    ON password_recovery_requests (active_slot_key);
