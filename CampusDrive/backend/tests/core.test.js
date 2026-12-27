const test = require('node:test');
const assert = require('node:assert/strict');
const constants = require('../config/constants');
const { validateUploadedFile, sanitizeFilename, sha256 } = require('../utils/fileValidation');
const { generateShareToken, hashToken, generateInviteCode, slugify } = require('../utils/tokens');

test('system constants match strict hackathon parameters', () => {
  assert.equal(constants.TENANT_QUOTA_MB, 15);
  assert.equal(constants.TENANT_QUOTA_BYTES, 15 * 1024 * 1024);
  assert.equal(constants.SHARE_LINK_EXPIRY_MINUTES, 10);
  assert.equal(constants.MAX_RETAINED_VERSIONS, 3);
  assert.equal(constants.STORAGE_BUCKET, 'campusdrive');
  assert.deepEqual(constants.ALLOWED_EXTENSIONS, ['.pdf', '.png', '.jpg', '.jpeg', '.docx']);
});

test('validateUploadedFile accepts valid PDF magic bytes', () => {
  const buf = Buffer.from('%PDF-1.4\n%test', 'ascii');
  const res = validateUploadedFile({
    originalname: 'syllabus.pdf',
    mimetype: 'application/pdf',
    buffer: buf,
  });
  assert.equal(res.valid, true);
  assert.equal(res.extension, '.pdf');
  assert.equal(res.mimeType, 'application/pdf');
});

test('validateUploadedFile rejects spoofed PDF (wrong magic bytes)', () => {
  const buf = Buffer.from('not a real pdf', 'ascii');
  const res = validateUploadedFile({
    originalname: 'evil.pdf',
    mimetype: 'application/pdf',
    buffer: buf,
  });
  assert.equal(res.valid, false);
});

test('validateUploadedFile rejects disallowed extension', () => {
  const buf = Buffer.from('echo hi', 'ascii');
  const res = validateUploadedFile({
    originalname: 'script.sh',
    mimetype: 'application/x-sh',
    buffer: buf,
  });
  assert.equal(res.valid, false);
});

test('sanitizeFilename strips path traversal', () => {
  assert.equal(sanitizeFilename('../../etc/passwd.pdf'), 'passwd.pdf');
});

test('share token hashing is deterministic and secure', () => {
  const token = generateShareToken();
  assert.ok(token.length >= 32);
  assert.equal(hashToken(token), hashToken(token));
  assert.notEqual(hashToken(token), token);
});

test('invite code and slug generators produce expected format', () => {
  const code = generateInviteCode('GDG ABES');
  assert.match(code, /^[A-Z0-9]{1,4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  assert.ok(slugify('GDG ABES').startsWith('gdg-abes-'));
  assert.equal(sha256(Buffer.from('abc')).length, 64);
});
