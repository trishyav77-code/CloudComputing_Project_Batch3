const { supabaseAdmin } = require('../config/supabase');
const constants = require('../config/constants');

/**
 * Build the tenant-isolated Supabase Storage object path:
 * tenant_id/file_id/version_id/original_filename
 */
function buildStoragePath(tenantId, fileId, versionId, filename) {
  return `${tenantId}/${fileId}/${versionId}/${filename}`;
}

/**
 * Calculate actual storage usage for a tenant across ALL retained file versions.
 */
async function getTenantUsageBytes(tenantId) {
  const { data, error } = await supabaseAdmin
    .from('file_versions')
    .select('size_bytes')
    .eq('tenant_id', tenantId);

  if (error) throw error;

  return (data || []).reduce((sum, row) => sum + Number(row.size_bytes || 0), 0);
}

/**
 * Get detailed storage quota summary for a tenant.
 */
async function getQuotaSummary(tenantId) {
  const usedBytes = await getTenantUsageBytes(tenantId);
  const quotaBytes = constants.TENANT_QUOTA_BYTES;
  const remainingBytes = Math.max(0, quotaBytes - usedBytes);
  const percentUsed = Number(((usedBytes / quotaBytes) * 100).toFixed(2));

  return {
    quota_bytes: quotaBytes,
    quota_mb: constants.TENANT_QUOTA_MB,
    used_bytes: usedBytes,
    used_mb: Number((usedBytes / (1024 * 1024)).toFixed(2)),
    remaining_bytes: remainingBytes,
    remaining_mb: Number((remainingBytes / (1024 * 1024)).toFixed(2)),
    percent_used: Math.min(100, percentUsed),
  };
}

/**
 * Upload a file buffer to the private Supabase Storage bucket.
 */
async function uploadObject(storagePath, buffer, contentType) {
  const { error } = await supabaseAdmin.storage
    .from(constants.STORAGE_BUCKET)
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }
  return storagePath;
}

/**
 * Delete one or more object paths from Supabase Storage.
 */
async function deleteObjects(paths) {
  const validPaths = (paths || []).filter(Boolean);
  if (validPaths.length === 0) return;

  const { error } = await supabaseAdmin.storage
    .from(constants.STORAGE_BUCKET)
    .remove(validPaths);

  if (error) {
    console.error('[Storage Delete Warning]', error.message);
  }
}

/**
 * Download an object buffer from Supabase Storage (used for streaming & restore).
 */
async function downloadObject(storagePath) {
  const { data, error } = await supabaseAdmin.storage
    .from(constants.STORAGE_BUCKET)
    .download(storagePath);

  if (error || !data) {
    throw new Error(`Storage download failed: ${error?.message || 'Object not found'}`);
  }

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Create a short-lived signed URL for authenticated preview/download.
 */
async function createSignedUrl(storagePath, expiresInSeconds = constants.SIGNED_URL_EXPIRY_SECONDS) {
  const { data, error } = await supabaseAdmin.storage
    .from(constants.STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(`Failed to create signed URL: ${error?.message || 'Unknown error'}`);
  }
  return data.signedUrl;
}

module.exports = {
  buildStoragePath,
  getTenantUsageBytes,
  getQuotaSummary,
  uploadObject,
  deleteObjects,
  downloadObject,
  createSignedUrl,
};
