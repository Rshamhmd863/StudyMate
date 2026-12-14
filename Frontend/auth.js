/* Session handling: the JWT from /auth/login is kept in localStorage and
   sent as "Authorization: Bearer <token>" on every request. */

const KEYS = { token: 'studymate.token', user: 'studymate.user', mode: 'studymate.mode' };

function getToken() { return localStorage.getItem(KEYS.token); }
function getUser() {
  try { return JSON.parse(localStorage.getItem(KEYS.user) || 'null'); } catch (e) { return null; }
}
function getMode() { return localStorage.getItem(KEYS.mode) || 'live'; }
function isDemo() { return getMode() === 'demo'; }

function setSession(token, user, mode) {
  localStorage.setItem(KEYS.token, token);
  localStorage.setItem(KEYS.user, JSON.stringify(user));
  localStorage.setItem(KEYS.mode, mode || 'live');
}

function clearSession() {
  localStorage.removeItem(KEYS.token);
  localStorage.removeItem(KEYS.user);
  localStorage.removeItem(KEYS.mode);
}

/* Called at the top of every private page. */
function requireAuth(loginPath) {
  if (!getToken()) {
    location.replace(loginPath || 'index.html');
    return false;
  }
  return true;
}

function logout() {
  clearSession();
  location.replace('index.html');
}

function initials(name) {
  return (name || '?').trim().split(/\s+/).slice(0, 2).map(function (p) { return p[0]; }).join('').toUpperCase();
}
