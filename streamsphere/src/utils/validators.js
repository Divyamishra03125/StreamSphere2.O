export function isSafeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true; // Local relative path e.g. /media/playback-test.mp4
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function evaluatePasswordStrength(password) {
  const pwd = String(password || '');
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (pwd.length === 0) return { score: 0, label: 'Enter a password' };
  if (score <= 1) return { score: 1, label: 'Weak (use 8+ chars, numbers & symbols)' };
  if (score === 2) return { score: 2, label: 'Fair' };
  if (score === 3) return { score: 3, label: 'Strong' };
  return { score: 4, label: 'Very Strong' };
}

export function isValidRoomCode(code) {
  return /^[A-Z0-9]{4,10}$/.test(String(code || '').trim().toUpperCase());
}
