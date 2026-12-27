const { supabaseAdmin } = require('../config/supabase');

/**
 * Record an audit event in PostgreSQL `activities`.
 * Actions: 'UPLOAD' | 'DOWNLOAD' | 'SHARE' | 'RESTORE' | 'DELETE'
 */
async function logActivity({ tenantId, userId = null, fileId = null, action, metadata = {} }) {
  try {
    const { error } = await supabaseAdmin.from('activities').insert({
      tenant_id: tenantId,
      user_id: userId,
      file_id: fileId,
      action,
      metadata,
    });
    if (error) {
      console.error('[ActivityLog Error]', error.message);
    }
  } catch (err) {
    console.error('[ActivityLog Exception]', err.message);
  }
}

module.exports = {
  logActivity,
};
