const path = require('path');
const crypto = require('crypto');
const constants = require('../config/constants');

/**
 * Compute SHA-256 hash of a file buffer.
 */
function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Sanitize original filename to prevent path traversal and special-char issues.
 */
function sanitizeFilename(filename) {
  const base = path.basename(filename || 'file').trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._\-() ]/g, '_');
  return cleaned.length > 0 ? cleaned.slice(0, 200) : 'file';
}

/**
 * Inspect file magic bytes to verify true content type.
 * We do NOT trust the browser-provided MIME type alone.
 */
function detectMimeFromMagicBytes(buffer, ext) {
  if (!buffer || buffer.length < 4) return null;

  // PDF: %PDF (25 50 44 46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return 'application/pdf';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // DOCX: ZIP header PK\x03\x04 (50 4B 03 04) + extension must be .docx
  if (
    ext === '.docx' &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    // Check for word/ or [Content_Types].xml marker in buffer to ensure it's DOCX, not arbitrary zip
    const preview = buffer.subarray(0, Math.min(buffer.length, 4096)).toString('latin1');
    if (preview.includes('word/') || preview.includes('[Content_Types].xml')) {
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }
    return null;
  }

  return null;
}

/**
 * Validate uploaded file extension, declared MIME type, and actual magic bytes.
 * Returns { valid, extension, mimeType, error }.
 */
function validateUploadedFile(file) {
  if (!file || !file.buffer) {
    return { valid: false, error: 'No file data provided.' };
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!constants.ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `File type "${ext || 'unknown'}" is not allowed. Allowed types: PDF, PNG, JPG, DOCX.`,
    };
  }

  const allowedMimes = constants.ALLOWED_MIME_TYPES[ext] || [];
  if (file.mimetype && !allowedMimes.includes(file.mimetype)) {
    return {
      valid: false,
      error: `Invalid MIME type "${file.mimetype}" for extension "${ext}".`,
    };
  }

  const detectedMime = detectMimeFromMagicBytes(file.buffer, ext);
  if (!detectedMime) {
    return {
      valid: false,
      error: `File content does not match a valid ${ext.toUpperCase()} file.`,
    };
  }

  // Ensure detected MIME matches extension
  const expectedPrimaryMime = allowedMimes[0];
  if (detectedMime !== expectedPrimaryMime) {
    return {
      valid: false,
      error: `File content (${detectedMime}) does not match extension (${ext}).`,
    };
  }

  return {
    valid: true,
    extension: ext,
    mimeType: detectedMime,
  };
}

module.exports = {
  sha256,
  sanitizeFilename,
  detectMimeFromMagicBytes,
  validateUploadedFile,
};
