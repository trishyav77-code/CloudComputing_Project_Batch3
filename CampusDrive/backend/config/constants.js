/**
 * CampusDrive — Central System Parameters
 * Single source of truth. Do NOT duplicate these values elsewhere.
 * Problem 3 | ABES Cloud Hackathon 2026
 */

const BYTES_PER_MB = 1024 * 1024;

const SYSTEM_CONSTANTS = Object.freeze({
  // Storage quota per tenant: 15 MB
  TENANT_QUOTA_MB: 15,
  TENANT_QUOTA_BYTES: 15 * BYTES_PER_MB,

  // Expiring share link duration: 10 minutes
  SHARE_LINK_EXPIRY_MINUTES: 10,
  SHARE_LINK_EXPIRY_MS: 10 * 60 * 1000,

  // Maximum retained versions per logical file
  MAX_RETAINED_VERSIONS: 3,

  // Private Supabase Storage bucket name
  STORAGE_BUCKET: 'campusdrive',

  // Allowed file types (PDF, PNG, JPG, DOCX)
  ALLOWED_EXTENSIONS: Object.freeze(['.pdf', '.png', '.jpg', '.jpeg', '.docx']),

  ALLOWED_MIME_TYPES: Object.freeze({
    '.pdf': ['application/pdf'],
    '.png': ['image/png'],
    '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'],
    '.docx': [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip', // DOCX is a ZIP container; verified further by magic bytes
    ],
  }),

  // Signed URL expiry for internal authenticated downloads/previews (seconds)
  SIGNED_URL_EXPIRY_SECONDS: 60,
});

module.exports = SYSTEM_CONSTANTS;
