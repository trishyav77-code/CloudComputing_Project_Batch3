const { supabaseAnon, supabaseAdmin, isConfigured } = require('../config/supabase');

/**
 * POST /auth/signup
 */
async function signup(req, res, next) {
  try {
    if (!isConfigured) {
      return res.status(503).json({ error: 'Supabase is not configured.' });
    }

    const { email, password, full_name } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const { data, error } = await supabaseAnon.auth.signUp({
      email: String(email).trim().toLowerCase(),
      password: String(password),
      options: {
        data: {
          full_name: String(full_name || '').trim() || String(email).split('@')[0],
        },
      },
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Ensure profile row exists even if trigger is delayed
    if (data.user) {
      await supabaseAdmin.from('profiles').upsert(
        {
          id: data.user.id,
          email: data.user.email,
          full_name: String(full_name || '').trim() || data.user.email.split('@')[0],
        },
        { onConflict: 'id' }
      );
    }

    return res.status(201).json({
      message: data.session
        ? 'Account created successfully.'
        : 'Account created! Please check your email to confirm your account.',
      user: data.user,
      session: data.session,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /auth/login
 */
async function login(req, res, next) {
  try {
    if (!isConfigured) {
      return res.status(503).json({ error: 'Supabase is not configured.' });
    }

    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const { data, error } = await supabaseAnon.auth.signInWithPassword({
      email: String(email).trim().toLowerCase(),
      password: String(password),
    });

    if (error) {
      return res.status(401).json({ error: error.message });
    }

    return res.json({
      user: data.user,
      session: data.session,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  login,
};
