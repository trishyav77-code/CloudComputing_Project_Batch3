const crypto = require('crypto');

/**
 * Generate a cryptographically secure random share token (URL-safe base64).
 */
function generateShareToken() {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Hash a share token using SHA-256 before storing or querying in PostgreSQL.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/**
 * Generate a human-readable unique tenant invite code (e.g., ABES-7K4M-9P2Q).
 */
function generateInviteCode(prefix = 'CD') {
  const cleanPrefix = prefix.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4) || 'CD';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += chars[bytes[i] % chars.length];
    part2 += chars[bytes[i + 4] % chars.length];
  }
  return `${cleanPrefix}-${part1}-${part2}`;
}

/**
 * Generate a URL-safe slug from a tenant name.
 */
function slugify(text) {
  const base = String(text || 'tenant')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'club'}-${suffix}`;
}

module.exports = {
  generateShareToken,
  hashToken,
  generateInviteCode,
  slugify,
};
