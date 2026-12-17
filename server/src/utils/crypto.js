import crypto from 'node:crypto';

export function generateSessionId() {
  return crypto.randomBytes(16).toString('hex');
}

export function generateRoomId() {
  return `rm_${crypto.randomBytes(12).toString('hex')}`;
}

export function generateInviteCode() {
  // 8-character unpredictable alphanumeric code (no ambiguous 0/O/1/I)
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function normalizeInviteCode(code) {
  return String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function hashInviteCode(code) {
  const normalized = normalizeInviteCode(code);
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function generateResetToken() {
  const raw = crypto.randomBytes(24).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

export function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}
