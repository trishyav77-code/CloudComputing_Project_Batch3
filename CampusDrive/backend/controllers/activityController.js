const { supabaseAdmin } = require('../config/supabase');

/**
 * GET /activities
 * List activity audit log for the authenticated user's tenant.
 */
async function listActivities(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const { data: activities, error } = await supabaseAdmin
      .from('activities')
      .select(`
        id, action, file_id, metadata, created_at,
        user:profiles!activities_user_id_fkey(full_name, email),
        file:files!activities_file_id_fkey(filename)
      `)
      .eq('tenant_id', req.tenant.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    return res.json({
      activities: (activities || []).map((a) => ({
        id: a.id,
        action: a.action,
        file_id: a.file_id,
        filename: a.file?.filename || a.metadata?.filename || 'File',
        user_name: a.user?.full_name || a.user?.email || (a.metadata?.via_share_link ? 'Public Link' : 'System'),
        user_email: a.user?.email || '',
        metadata: a.metadata || {},
        created_at: a.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listActivities,
};
