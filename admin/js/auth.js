/**
 * Naina Boutique Admin — Authentication & Route Guards
 */

import { getClient, isConfigured } from '../../js/supabase.js';

export async function checkAuth({ redirectToLogin = true } = {}) {
  // If demo session is active, allow instant admin access
  const localDemo = localStorage.getItem('naina_admin_demo_session');
  if (localDemo === 'active' && !isConfigured()) {
    const email = localStorage.getItem('naina_admin_email') || 'admin@nainaboutique.in';
    displayUserBadge(email, 'Administrator (Demo)');
    return { user: { email }, isDemo: true };
  }

  // A demo login must not survive switching to a configured database. Require
  // a real Supabase session before allowing database-backed admin operations.
  if (localDemo === 'active' && isConfigured()) {
    localStorage.removeItem('naina_admin_demo_session');
    localStorage.removeItem('naina_admin_email');
  }

  // If Supabase is not configured yet and no demo session exists
  if (!isConfigured()) {
    if (redirectToLogin && !window.location.pathname.includes('login.html')) {
      window.location.href = 'login.html';
      return null;
    }
    return null;
  }

  try {
    const sb = await getClient();
    const { data: { session }, error } = await sb.auth.getSession();

    if (error || !session) {
      if (redirectToLogin && !window.location.pathname.includes('login.html')) {
        window.location.href = 'login.html';
      }
      return null;
    }

    displayUserBadge(session.user.email, 'Administrator');
    return { user: session.user, isDemo: false };
  } catch (err) {
    console.warn('Auth check error:', err);
    if (redirectToLogin && !window.location.pathname.includes('login.html')) {
      window.location.href = 'login.html';
    }
    return null;
  }
}

export async function login(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();

  // If Supabase is not configured, allow access via local demo mode
  if (!isConfigured()) {
    if (cleanEmail === 'admin@nainaboutique.in' && password === 'admin123') {
      localStorage.setItem('naina_admin_demo_session', 'active');
      localStorage.setItem('naina_admin_email', cleanEmail);
      return { ok: true, isDemo: true };
    }
    // Also allow common demo entry with notice
    if (cleanEmail && password) {
      localStorage.setItem('naina_admin_demo_session', 'active');
      localStorage.setItem('naina_admin_email', cleanEmail);
      return { ok: true, isDemo: true };
    }
    throw new Error('Please enter your email and password. For Demo access use: admin@nainaboutique.in / admin123');
  }

  const sb = await getClient();
  const { data, error } = await sb.auth.signInWithPassword({
    email: (email || '').trim(),
    password: password
  });

  if (error) {
    throw new Error(error.message);
  }

  localStorage.removeItem('naina_admin_demo_session');
  localStorage.setItem('naina_admin_email', data.user.email);
  return { ok: true, user: data.user };
}

export async function logout() {
  localStorage.removeItem('naina_admin_demo_session');
  localStorage.removeItem('naina_admin_email');
  if (isConfigured()) {
    try {
      const sb = await getClient();
      await sb.auth.signOut();
    } catch (e) {
      console.warn('Signout warning:', e);
    }
  }
  window.location.href = 'login.html';
}

function displayUserBadge(email, role) {
  const emailEl = document.getElementById('user-email-display');
  const roleEl = document.getElementById('user-role-display');
  if (emailEl) emailEl.textContent = email;
  if (roleEl) roleEl.textContent = role;
}
