const { supabaseAdmin } = require('../config/supabase');
const constants = require('../config/constants');
const { generateInviteCode, slugify } = require('../utils/tokens');
const { getQuotaSummary } = require('../services/storageService');

/**
 * POST /tenants
 * Create a new club or department tenant. Creator becomes owner.
 */
async function createTenant(req, res, next) {
  try {
    const { name, description } = req.body || {};
    const trimmedName = String(name || '').trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      return res.status(400).json({ error: 'Tenant name must be between 2 and 80 characters.' });
    }

    // Create tenant
    const { data: tenant, error: tenantError } = await supabaseAdmin
      .from('tenants')
      .insert({
        name: trimmedName,
        slug: slugify(trimmedName),
        description: String(description || '').trim(),
        quota_bytes: constants.TENANT_QUOTA_BYTES,
        created_by: req.user.id,
      })
      .select()
      .single();

    if (tenantError) throw tenantError;

    // Make creator the owner
    const { error: membershipError } = await supabaseAdmin.from('memberships').insert({
      tenant_id: tenant.id,
      user_id: req.user.id,
      role: 'owner',
    });

    if (membershipError) throw membershipError;

    // Generate initial unique invite code
    const code = generateInviteCode(trimmedName);
    const { data: invite, error: inviteError } = await supabaseAdmin
      .from('invite_codes')
      .insert({
        tenant_id: tenant.id,
        code,
        created_by: req.user.id,
        is_active: true,
      })
      .select()
      .single();

    if (inviteError) throw inviteError;

    return res.status(201).json({
      tenant,
      role: 'owner',
      invite_code: invite.code,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /tenants/me
 * Return current user's tenant info, role, invite code, member count, file count, and storage usage.
 */
async function getMyTenant(req, res, next) {
  try {
    const tenantId = req.tenant.id;

    const [quota, filesRes, membersRes, inviteRes] = await Promise.all([
      getQuotaSummary(tenantId),
      supabaseAdmin
        .from('files')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabaseAdmin
        .from('memberships')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabaseAdmin
        .from('invite_codes')
        .select('code, created_at, uses_count, is_active')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    return res.json({
      tenant: req.tenant,
      role: req.membership.role,
      joined_at: req.membership.joined_at,
      total_files: filesRes.count || 0,
      total_members: membersRes.count || 0,
      invite_code: inviteRes.data?.code || null,
      storage: quota,
      user: req.user,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /tenants/invite
 * Generate a new active invitation code (owner only).
 */
async function createInviteCode(req, res, next) {
  try {
    const code = generateInviteCode(req.tenant.name);

    const { data: invite, error } = await supabaseAdmin
      .from('invite_codes')
      .insert({
        tenant_id: req.tenant.id,
        code,
        created_by: req.user.id,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      invite_code: invite.code,
      created_at: invite.created_at,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /tenants/join
 * Join an existing tenant using a valid invitation code.
 */
async function joinTenant(req, res, next) {
  try {
    const rawCode = String(req.body?.code || '').trim().toUpperCase();
    if (!rawCode) {
      return res.status(400).json({ error: 'Invitation code is required.' });
    }

    const { data: invite, error: inviteErr } = await supabaseAdmin
      .from('invite_codes')
      .select('id, tenant_id, code, is_active, uses_count, max_uses, expires_at, tenants(id, name, slug, description, quota_bytes)')
      .eq('code', rawCode)
      .maybeSingle();

    if (inviteErr) throw inviteErr;

    if (!invite || !invite.is_active) {
      return res.status(404).json({ error: 'Invalid or inactive invitation code.' });
    }

    if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
      return res.status(410).json({ error: 'This invitation code has expired.' });
    }

    if (invite.max_uses && invite.uses_count >= invite.max_uses) {
      return res.status(403).json({ error: 'This invitation code has reached its maximum uses.' });
    }

    // Check if already a member
    const { data: existing } = await supabaseAdmin
      .from('memberships')
      .select('id, role')
      .eq('tenant_id', invite.tenant_id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (existing) {
      return res.status(200).json({
        message: 'You are already a member of this club/department.',
        tenant: invite.tenants,
        role: existing.role,
      });
    }

    const { error: joinErr } = await supabaseAdmin.from('memberships').insert({
      tenant_id: invite.tenant_id,
      user_id: req.user.id,
      role: 'member',
    });

    if (joinErr) throw joinErr;

    await supabaseAdmin
      .from('invite_codes')
      .update({ uses_count: (invite.uses_count || 0) + 1 })
      .eq('id', invite.id);

    return res.status(201).json({
      message: `Successfully joined ${invite.tenants.name}.`,
      tenant: invite.tenants,
      role: 'member',
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /members
 * List members of the current tenant.
 */
async function getMembers(req, res, next) {
  try {
    const { data: members, error } = await supabaseAdmin
      .from('memberships')
      .select('id, role, joined_at, user_id, profiles(id, email, full_name, avatar_url)')
      .eq('tenant_id', req.tenant.id)
      .order('joined_at', { ascending: true });

    if (error) throw error;

    const { data: invite } = await supabaseAdmin
      .from('invite_codes')
      .select('code')
      .eq('tenant_id', req.tenant.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return res.json({
      members: (members || []).map((m) => ({
        id: m.id,
        user_id: m.user_id,
        role: m.role,
        joined_at: m.joined_at,
        full_name: m.profiles?.full_name || 'Unknown User',
        email: m.profiles?.email || '',
        avatar_url: m.profiles?.avatar_url || null,
      })),
      invite_code: invite?.code || null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createTenant,
  getMyTenant,
  createInviteCode,
  joinTenant,
  getMembers,
};
