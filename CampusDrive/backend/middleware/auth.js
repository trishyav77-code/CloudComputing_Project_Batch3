const { supabaseAdmin, isConfigured } = require('../config/supabase');

/**
 * Require a valid Supabase JWT access token.
 * Attaches req.user = { id, email, full_name }.
 */
async function requireAuth(req, res, next) {
  try {
    if (!isConfigured || !supabaseAdmin) {
      return res.status(503).json({
        error: 'Supabase is not configured on the server. Check backend/.env variables.',
      });
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Empty access token.' });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired access token.' });
    }

    // Fetch profile if present
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, avatar_url')
      .eq('id', data.user.id)
      .maybeSingle();

    req.user = {
      id: data.user.id,
      email: profile?.email || data.user.email,
      full_name:
        profile?.full_name ||
        data.user.user_metadata?.full_name ||
        (data.user.email || '').split('@')[0],
      avatar_url: profile?.avatar_url || null,
    };
    req.accessToken = token;

    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Fetch the authenticated user's active tenant membership from PostgreSQL.
 * NEVER trusts tenant_id or role supplied by the frontend.
 * Attaches req.tenant and req.membership.
 */
async function requireTenant(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const { data: membership, error } = await supabaseAdmin
      .from('memberships')
      .select('id, tenant_id, user_id, role, joined_at, tenants(id, name, slug, description, quota_bytes, created_at)')
      .eq('user_id', req.user.id)
      .order('joined_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return next(error);
    }

    if (!membership || !membership.tenants) {
      return res.status(403).json({
        error: 'You do not belong to any club or department yet. Create or join a tenant first.',
        code: 'NO_TENANT',
      });
    }

    req.membership = {
      id: membership.id,
      tenant_id: membership.tenant_id,
      role: membership.role,
      joined_at: membership.joined_at,
    };
    req.tenant = membership.tenants;

    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforce that the authenticated user is an Owner of their current tenant.
 */
function requireOwner(req, res, next) {
  if (!req.membership || req.membership.role !== 'owner') {
    return res.status(403).json({
      error: 'Only the tenant owner can perform this action.',
    });
  }
  return next();
}

module.exports = {
  requireAuth,
  requireTenant,
  requireOwner,
};
