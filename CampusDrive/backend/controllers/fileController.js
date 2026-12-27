const crypto = require('crypto');
const { supabaseAdmin } = require('../config/supabase');
const constants = require('../config/constants');
const { validateUploadedFile, sanitizeFilename, sha256 } = require('../utils/fileValidation');
const {
  buildStoragePath,
  getTenantUsageBytes,
  getQuotaSummary,
  uploadObject,
  deleteObjects,
  downloadObject,
  createSignedUrl,
} = require('../services/storageService');
const { logActivity } = require('../services/activityService');

/**
 * Helper to prune oldest versions beyond MAX_RETAINED_VERSIONS (3).
 * Deletes both storage object and metadata row.
 */
async function enforceVersionRetention(fileId, tenantId) {
  const { data: versions, error } = await supabaseAdmin
    .from('file_versions')
    .select('id, version_number, storage_path')
    .eq('file_id', fileId)
    .eq('tenant_id', tenantId)
    .order('version_number', { ascending: false });

  if (error || !versions) return;

  if (versions.length > constants.MAX_RETAINED_VERSIONS) {
    const toDelete = versions.slice(constants.MAX_RETAINED_VERSIONS);
    const paths = toDelete.map((v) => v.storage_path);
    const ids = toDelete.map((v) => v.id);

    await deleteObjects(paths);
    await supabaseAdmin
      .from('file_versions')
      .delete()
      .in('id', ids)
      .eq('tenant_id', tenantId);
  }
}

/**
 * POST /files/upload
 * Upload a file with strict type validation, magic byte check,
 * 15 MB tenant quota enforcement, SHA-256 duplicate detection, and 3-version retention.
 */
async function uploadFile(req, res, next) {
  let uploadedStoragePath = null;
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    // 1. Validate extension, MIME type, and magic bytes
    const validation = validateUploadedFile(file);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const tenantId = req.tenant.id;
    const filename = sanitizeFilename(file.originalname);
    const sizeBytes = file.size || file.buffer.length;
    const contentHash = sha256(file.buffer);

    // 2. Check existing tenant quota usage across all retained versions
    const usedBytes = await getTenantUsageBytes(tenantId);
    const quotaBytes = constants.TENANT_QUOTA_BYTES;
    const remainingBytes = Math.max(0, quotaBytes - usedBytes);

    if (usedBytes + sizeBytes > quotaBytes) {
      return res.status(413).json({
        error: `Upload rejected: exceeds your club's ${constants.TENANT_QUOTA_MB} MB storage quota.`,
        total_quota_bytes: quotaBytes,
        used_storage_bytes: usedBytes,
        remaining_storage_bytes: remainingBytes,
        requested_upload_bytes: sizeBytes,
        total_quota_mb: constants.TENANT_QUOTA_MB,
        used_storage_mb: Number((usedBytes / (1024 * 1024)).toFixed(2)),
        remaining_storage_mb: Number((remainingBytes / (1024 * 1024)).toFixed(2)),
        requested_upload_mb: Number((sizeBytes / (1024 * 1024)).toFixed(2)),
      });
    }

    // 3. Duplicate content warning check (SHA-256 within same tenant)
    const { data: duplicateVersion } = await supabaseAdmin
      .from('file_versions')
      .select('id, file_id, files(filename)')
      .eq('tenant_id', tenantId)
      .eq('sha256_hash', contentHash)
      .limit(1)
      .maybeSingle();

    // 4. Find or create logical file record within tenant
    let { data: existingFile } = await supabaseAdmin
      .from('files')
      .select('id, filename, current_version_id')
      .eq('tenant_id', tenantId)
      .eq('filename', filename)
      .maybeSingle();

    let logicalFileId;
    let nextVersionNumber = 1;
    let isNewFile = false;

    if (existingFile) {
      logicalFileId = existingFile.id;
      const { data: latestVer } = await supabaseAdmin
        .from('file_versions')
        .select('version_number')
        .eq('file_id', logicalFileId)
        .eq('tenant_id', tenantId)
        .order('version_number', { ascending: false })
        .limit(1)
        .maybeSingle();
      nextVersionNumber = (latestVer?.version_number || 0) + 1;
    } else {
      isNewFile = true;
      const { data: createdFile, error: createFileErr } = await supabaseAdmin
        .from('files')
        .insert({
          tenant_id: tenantId,
          filename,
          mime_type: validation.mimeType,
          extension: validation.extension,
          created_by: req.user.id,
        })
        .select()
        .single();

      if (createFileErr) throw createFileErr;
      logicalFileId = createdFile.id;
      existingFile = createdFile;
    }

    // 5. Upload object to private Supabase Storage bucket
    const versionId = crypto.randomUUID();
    const storagePath = buildStoragePath(tenantId, logicalFileId, versionId, filename);
    await uploadObject(storagePath, file.buffer, validation.mimeType);
    uploadedStoragePath = storagePath;

    // 6. Insert version metadata
    const { data: newVersion, error: versionErr } = await supabaseAdmin
      .from('file_versions')
      .insert({
        id: versionId,
        file_id: logicalFileId,
        tenant_id: tenantId,
        version_number: nextVersionNumber,
        storage_path: storagePath,
        size_bytes: sizeBytes,
        mime_type: validation.mimeType,
        sha256_hash: contentHash,
        uploaded_by: req.user.id,
      })
      .select()
      .single();

    if (versionErr) {
      // Clean up orphaned object if metadata insert fails
      await deleteObjects([storagePath]);
      if (isNewFile) {
        await supabaseAdmin.from('files').delete().eq('id', logicalFileId);
      }
      throw versionErr;
    }

    // 7. Update logical file's current_version_id
    await supabaseAdmin
      .from('files')
      .update({
        current_version_id: newVersion.id,
        mime_type: validation.mimeType,
        updated_at: new Date().toISOString(),
      })
      .eq('id', logicalFileId)
      .eq('tenant_id', tenantId);

    // 8. Enforce MAX_RETAINED_VERSIONS (3)
    await enforceVersionRetention(logicalFileId, tenantId);

    // 9. Log activity
    await logActivity({
      tenantId,
      userId: req.user.id,
      fileId: logicalFileId,
      action: 'UPLOAD',
      metadata: {
        filename,
        version_number: nextVersionNumber,
        size_bytes: sizeBytes,
        duplicate_detected: Boolean(duplicateVersion),
      },
    });

    const quota = await getQuotaSummary(tenantId);

    return res.status(201).json({
      message: isNewFile
        ? `"${filename}" uploaded successfully.`
        : `New version (v${nextVersionNumber}) of "${filename}" uploaded.`,
      file: {
        id: logicalFileId,
        filename,
        mime_type: validation.mimeType,
        extension: validation.extension,
        current_version_id: newVersion.id,
        version_number: nextVersionNumber,
        size_bytes: sizeBytes,
      },
      version: newVersion,
      duplicate_warning: duplicateVersion
        ? `Identical content already exists in "${duplicateVersion.files?.filename || 'another file'}".`
        : null,
      storage: quota,
    });
  } catch (err) {
    if (uploadedStoragePath) {
      await deleteObjects([uploadedStoragePath]).catch(() => {});
    }
    return next(err);
  }
}

/**
 * GET /files
 * List all files belonging to the authenticated user's tenant.
 */
async function listFiles(req, res, next) {
  try {
    const tenantId = req.tenant.id;
    const { search, type, sort = 'date', order = 'desc' } = req.query;

    const { data: files, error } = await supabaseAdmin
      .from('files')
      .select(`
        id,
        filename,
        mime_type,
        extension,
        current_version_id,
        created_by,
        created_at,
        updated_at,
        uploader:profiles!files_created_by_fkey(full_name, email),
        versions:file_versions!file_versions_file_id_fkey(id, version_number, size_bytes, created_at, uploaded_by)
      `)
      .eq('tenant_id', tenantId);

    if (error) throw error;

    let result = (files || []).map((f) => {
      const currentVer = (f.versions || []).find((v) => v.id === f.current_version_id) ||
        (f.versions || []).sort((a, b) => b.version_number - a.version_number)[0];
      const totalRetainedBytes = (f.versions || []).reduce(
        (sum, v) => sum + Number(v.size_bytes || 0),
        0
      );
      return {
        id: f.id,
        filename: f.filename,
        mime_type: f.mime_type,
        extension: f.extension,
        current_version_id: f.current_version_id,
        version_number: currentVer?.version_number || 1,
        version_count: (f.versions || []).length,
        size_bytes: Number(currentVer?.size_bytes || 0),
        total_retained_bytes: totalRetainedBytes,
        uploaded_by_name: f.uploader?.full_name || f.uploader?.email || 'Member',
        uploaded_by_email: f.uploader?.email || '',
        created_at: f.created_at,
        updated_at: f.updated_at,
      };
    });

    if (search) {
      const q = String(search).toLowerCase();
      result = result.filter((f) => f.filename.toLowerCase().includes(q));
    }

    if (type && type !== 'all') {
      const t = String(type).toLowerCase();
      if (t === 'image') {
        result = result.filter((f) => ['.png', '.jpg', '.jpeg'].includes(f.extension));
      } else {
        result = result.filter((f) => f.extension === `.${t}` || f.extension === t);
      }
    }

    const dir = String(order).toLowerCase() === 'asc' ? 1 : -1;
    result.sort((a, b) => {
      if (sort === 'name') return a.filename.localeCompare(b.filename) * dir;
      if (sort === 'size') return (a.size_bytes - b.size_bytes) * dir;
      return (new Date(a.updated_at) - new Date(b.updated_at)) * dir;
    });

    return res.json({ files: result });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /files/:id
 * Get single file details (strictly tenant-isolated).
 */
async function getFileById(req, res, next) {
  try {
    const { id } = req.params;
    const tenantId = req.tenant.id;

    const { data: file, error } = await supabaseAdmin
      .from('files')
      .select(`
        id, filename, mime_type, extension, current_version_id, created_at, updated_at,
        uploader:profiles!files_created_by_fkey(full_name, email)
      `)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (error) throw error;
    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const { data: currentVersion } = await supabaseAdmin
      .from('file_versions')
      .select('id, version_number, size_bytes, storage_path, created_at')
      .eq('id', file.current_version_id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    return res.json({
      file: {
        ...file,
        version_number: currentVersion?.version_number || 1,
        size_bytes: Number(currentVersion?.size_bytes || 0),
        uploaded_by_name: file.uploader?.full_name || 'Member',
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /files/:id/download
 * Stream or return a short-lived signed URL for an authenticated tenant member.
 */
async function downloadFile(req, res, next) {
  try {
    const { id } = req.params;
    const tenantId = req.tenant.id;
    const mode = req.query.mode || 'url'; // 'url' returns signed URL, 'stream' streams bytes

    const { data: file, error } = await supabaseAdmin
      .from('files')
      .select('id, filename, mime_type, current_version_id')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (error) throw error;
    if (!file || !file.current_version_id) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const { data: version, error: verErr } = await supabaseAdmin
      .from('file_versions')
      .select('id, version_number, storage_path, size_bytes, mime_type')
      .eq('id', file.current_version_id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (verErr || !version) {
      return res.status(404).json({ error: 'File version not found.' });
    }

    await logActivity({
      tenantId,
      userId: req.user.id,
      fileId: file.id,
      action: 'DOWNLOAD',
      metadata: {
        filename: file.filename,
        version_number: version.version_number,
      },
    });

    if (mode === 'stream') {
      const buffer = await downloadObject(version.storage_path);
      res.setHeader('Content-Type', version.mime_type || file.mime_type);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(file.filename)}"`
      );
      return res.send(buffer);
    }

    const signedUrl = await createSignedUrl(version.storage_path);
    return res.json({
      signed_url: signedUrl,
      filename: file.filename,
      mime_type: version.mime_type || file.mime_type,
      expires_in_seconds: constants.SIGNED_URL_EXPIRY_SECONDS,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /files/:id
 * Delete a logical file, ALL its retained version objects from Supabase Storage,
 * and free quota immediately.
 */
async function deleteFile(req, res, next) {
  try {
    const { id } = req.params;
    const tenantId = req.tenant.id;

    const { data: file, error } = await supabaseAdmin
      .from('files')
      .select('id, filename')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (error) throw error;
    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const { data: versions } = await supabaseAdmin
      .from('file_versions')
      .select('storage_path, size_bytes')
      .eq('file_id', id)
      .eq('tenant_id', tenantId);

    const paths = (versions || []).map((v) => v.storage_path);
    const freedBytes = (versions || []).reduce((sum, v) => sum + Number(v.size_bytes || 0), 0);

    // Log before deleting so file_id reference can be recorded cleanly
    await logActivity({
      tenantId,
      userId: req.user.id,
      fileId: null,
      action: 'DELETE',
      metadata: {
        deleted_file_id: file.id,
        filename: file.filename,
        freed_bytes: freedBytes,
        versions_deleted: paths.length,
      },
    });

    // Delete from Supabase Storage
    await deleteObjects(paths);

    // Delete logical file (cascades to file_versions and share_links)
    const { error: delErr } = await supabaseAdmin
      .from('files')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);

    if (delErr) throw delErr;

    const quota = await getQuotaSummary(tenantId);

    return res.json({
      message: `"${file.filename}" deleted. Storage freed immediately.`,
      freed_bytes: freedBytes,
      storage: quota,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /files/:id/versions
 * List retained versions for a file (strictly tenant-isolated).
 */
async function getFileVersions(req, res, next) {
  try {
    const { id } = req.params;
    const tenantId = req.tenant.id;

    const { data: file, error: fileErr } = await supabaseAdmin
      .from('files')
      .select('id, filename, mime_type, current_version_id')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (fileErr) throw fileErr;
    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const { data: versions, error } = await supabaseAdmin
      .from('file_versions')
      .select(`
        id, version_number, size_bytes, mime_type, sha256_hash, created_at, restored_from_version_id,
        uploader:profiles!file_versions_uploaded_by_fkey(full_name, email)
      `)
      .eq('file_id', id)
      .eq('tenant_id', tenantId)
      .order('version_number', { ascending: false });

    if (error) throw error;

    return res.json({
      file,
      max_retained_versions: constants.MAX_RETAINED_VERSIONS,
      versions: (versions || []).map((v) => ({
        id: v.id,
        version_number: v.version_number,
        size_bytes: Number(v.size_bytes),
        mime_type: v.mime_type,
        sha256_hash: v.sha256_hash,
        created_at: v.created_at,
        restored_from_version_id: v.restored_from_version_id,
        is_current: v.id === file.current_version_id,
        uploaded_by_name: v.uploader?.full_name || v.uploader?.email || 'Member',
      })),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /files/:id/restore/:versionId
 * Restore an older version as a NEW current version without overwriting history.
 * Enforces quota & 3-version retention limit.
 */
async function restoreFileVersion(req, res, next) {
  let newStoragePath = null;
  try {
    const { id, versionId } = req.params;
    const tenantId = req.tenant.id;

    // Verify file belongs to tenant
    const { data: file } = await supabaseAdmin
      .from('files')
      .select('id, filename, mime_type')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    // Verify target version belongs to file & tenant
    const { data: targetVersion } = await supabaseAdmin
      .from('file_versions')
      .select('*')
      .eq('id', versionId)
      .eq('file_id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (!targetVersion) {
      return res.status(404).json({ error: 'Version not found.' });
    }

    // Check quota before creating restored copy
    const usedBytes = await getTenantUsageBytes(tenantId);
    const sizeBytes = Number(targetVersion.size_bytes);
    if (usedBytes + sizeBytes > constants.TENANT_QUOTA_BYTES) {
      return res.status(413).json({
        error: `Cannot restore: creating a restored version would exceed the ${constants.TENANT_QUOTA_MB} MB tenant quota.`,
        total_quota_bytes: constants.TENANT_QUOTA_BYTES,
        used_storage_bytes: usedBytes,
        remaining_storage_bytes: Math.max(0, constants.TENANT_QUOTA_BYTES - usedBytes),
        requested_upload_bytes: sizeBytes,
      });
    }

    // Download original object bytes and upload as new version object
    const buffer = await downloadObject(targetVersion.storage_path);
    const { data: latestVer } = await supabaseAdmin
      .from('file_versions')
      .select('version_number')
      .eq('file_id', id)
      .eq('tenant_id', tenantId)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextVersionNumber = (latestVer?.version_number || 0) + 1;
    const newVersionId = crypto.randomUUID();
    newStoragePath = buildStoragePath(tenantId, id, newVersionId, file.filename);

    await uploadObject(newStoragePath, buffer, targetVersion.mime_type);

    const { data: restoredVersion, error: insertErr } = await supabaseAdmin
      .from('file_versions')
      .insert({
        id: newVersionId,
        file_id: id,
        tenant_id: tenantId,
        version_number: nextVersionNumber,
        storage_path: newStoragePath,
        size_bytes: sizeBytes,
        mime_type: targetVersion.mime_type,
        sha256_hash: targetVersion.sha256_hash,
        uploaded_by: req.user.id,
        restored_from_version_id: targetVersion.id,
      })
      .select()
      .single();

    if (insertErr) {
      await deleteObjects([newStoragePath]);
      throw insertErr;
    }

    await supabaseAdmin
      .from('files')
      .update({
        current_version_id: restoredVersion.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('tenant_id', tenantId);

    // Enforce 3-version retention limit
    await enforceVersionRetention(id, tenantId);

    await logActivity({
      tenantId,
      userId: req.user.id,
      fileId: id,
      action: 'RESTORE',
      metadata: {
        filename: file.filename,
        restored_from_version_number: targetVersion.version_number,
        new_version_number: nextVersionNumber,
      },
    });

    const quota = await getQuotaSummary(tenantId);

    return res.status(201).json({
      message: `Restored v${targetVersion.version_number} as new current version v${nextVersionNumber}.`,
      version: restoredVersion,
      storage: quota,
    });
  } catch (err) {
    if (newStoragePath) {
      await deleteObjects([newStoragePath]).catch(() => {});
    }
    return next(err);
  }
}

/**
 * GET /storage/usage
 * Get tenant storage usage summary & breakdown by file type.
 */
async function getStorageUsage(req, res, next) {
  try {
    const tenantId = req.tenant.id;
    const quota = await getQuotaSummary(tenantId);

    const { data: versions, error } = await supabaseAdmin
      .from('file_versions')
      .select('size_bytes, mime_type')
      .eq('tenant_id', tenantId);

    if (error) throw error;

    const breakdownMap = { PDF: 0, Images: 0, DOCX: 0 };
    for (const v of versions || []) {
      const bytes = Number(v.size_bytes || 0);
      if (v.mime_type === 'application/pdf') breakdownMap.PDF += bytes;
      else if (v.mime_type && v.mime_type.startsWith('image/')) breakdownMap.Images += bytes;
      else breakdownMap.DOCX += bytes;
    }

    const breakdown = Object.entries(breakdownMap).map(([name, bytes]) => ({
      name,
      bytes,
      mb: Number((bytes / (1024 * 1024)).toFixed(2)),
    }));

    return res.json({
      ...quota,
      breakdown,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  uploadFile,
  listFiles,
  getFileById,
  downloadFile,
  deleteFile,
  getFileVersions,
  restoreFileVersion,
  getStorageUsage,
};
