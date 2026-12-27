const { supabaseAdmin } = require('../config/supabase');
const constants = require('../config/constants');
const { generateShareToken, hashToken } = require('../utils/tokens');
const { downloadObject } = require('../services/storageService');
const { logActivity } = require('../services/activityService');

/**
 * POST /files/:id/share
 * Generate a cryptographically secure share link expiring in 10 minutes.
 * Only the SHA-256 hash of the token is stored in PostgreSQL.
 */
async function createShareLink(req, res, next) {
  try {
    const { id } = req.params;
    const tenantId = req.tenant.id;

    const { data: file, error: fileErr } = await supabaseAdmin
      .from('files')
      .select('id, filename, current_version_id')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (fileErr) throw fileErr;
    if (!file || !file.current_version_id) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const rawToken = generateShareToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + constants.SHARE_LINK_EXPIRY_MS).toISOString();

    const { data: shareLink, error } = await supabaseAdmin
      .from('share_links')
      .insert({
        tenant_id: tenantId,
        file_id: file.id,
        token_hash: tokenHash,
        created_by: req.user.id,
        expires_at: expiresAt,
      })
      .select('id, file_id, expires_at, created_at')
      .single();

    if (error) throw error;

    await logActivity({
      tenantId,
      userId: req.user.id,
      fileId: file.id,
      action: 'SHARE',
      metadata: {
        filename: file.filename,
        share_link_id: shareLink.id,
        expires_at: expiresAt,
      },
    });

    const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');

    return res.status(201).json({
      id: shareLink.id,
      file_id: file.id,
      filename: file.filename,
      token: rawToken,
      share_url: `${frontendBase}/share/${rawToken}`,
      api_url: `/share/${rawToken}`,
      expires_at: shareLink.expires_at,
      expires_in_minutes: constants.SHARE_LINK_EXPIRY_MINUTES,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /share/manage
 * List active and expired share links created within the authenticated tenant.
 */
async function listShareLinks(req, res, next) {
  try {
    const { data: links, error } = await supabaseAdmin
      .from('share_links')
      .select('id, file_id, expires_at, is_revoked, download_count, created_at, files(filename, extension)')
      .eq('tenant_id', req.tenant.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    const now = Date.now();
    return res.json({
      share_links: (links || []).map((l) => ({
        id: l.id,
        file_id: l.file_id,
        filename: l.files?.filename || 'Deleted file',
        extension: l.files?.extension || '',
        expires_at: l.expires_at,
        is_revoked: l.is_revoked,
        is_expired: new Date(l.expires_at).getTime() <= now,
        download_count: l.download_count || 0,
        created_at: l.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /share/:token
 * Public endpoint — NO authentication required.
 * Returns file metadata (default) or streams the file if ?download=1.
 * Returns HTTP 410 if expired or revoked.
 */
async function resolveShareLink(req, res, next) {
  try {
    const { token } = req.params;
    const isDownload = req.query.download === '1' || req.query.download === 'true';

    if (!token || token.length < 16) {
      return res.status(404).json({ error: 'Share link not found.' });
    }

    const tokenHash = hashToken(token);

    const { data: shareLink, error } = await supabaseAdmin
      .from('share_links')
      .select('id, tenant_id, file_id, expires_at, is_revoked, download_count, files(id, filename, mime_type, extension, current_version_id)')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (error) throw error;

    if (!shareLink) {
      return res.status(404).json({ error: 'Share link not found.' });
    }

    if (shareLink.is_revoked) {
      return res.status(410).json({ error: 'This share link has been revoked.' });
    }

    if (new Date(shareLink.expires_at).getTime() <= Date.now()) {
      return res.status(410).json({
        error: 'This share link has expired.',
        expired_at: shareLink.expires_at,
      });
    }

    const file = shareLink.files;
    if (!file || !file.current_version_id) {
      return res.status(410).json({ error: 'The shared file is no longer available.' });
    }

    const { data: version } = await supabaseAdmin
      .from('file_versions')
      .select('id, version_number, size_bytes, mime_type, storage_path')
      .eq('id', file.current_version_id)
      .eq('tenant_id', shareLink.tenant_id)
      .maybeSingle();

    if (!version) {
      return res.status(410).json({ error: 'The shared file version is no longer available.' });
    }

    if (!isDownload) {
      return res.json({
        filename: file.filename,
        extension: file.extension,
        mime_type: version.mime_type || file.mime_type,
        size_bytes: Number(version.size_bytes),
        expires_at: shareLink.expires_at,
      });
    }

    // Stream file through backend so permanent Supabase storage URLs are never exposed
    const buffer = await downloadObject(version.storage_path);

    await supabaseAdmin
      .from('share_links')
      .update({ download_count: (shareLink.download_count || 0) + 1 })
      .eq('id', shareLink.id);

    await logActivity({
      tenantId: shareLink.tenant_id,
      userId: null,
      fileId: file.id,
      action: 'DOWNLOAD',
      metadata: {
        filename: file.filename,
        via_share_link: true,
        share_link_id: shareLink.id,
      },
    });

    res.setHeader('Content-Type', version.mime_type || file.mime_type);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(file.filename)}"`
    );
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createShareLink,
  listShareLinks,
  resolveShareLink,
};
