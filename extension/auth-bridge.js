// Syncs JobTrack web app session (localStorage & postMessage) into chrome.storage.local
const TOKEN_KEY = 'jobtrack_token';
const USER_KEY = 'jobtrack_user';

function canUseStorage() {
  try {
    return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
  } catch {
    return false;
  }
}

function syncSession(token, user) {
  if (!token || typeof token !== 'string' || !canUseStorage()) return;
  try {
    chrome.storage.local.set({
      authToken: token,
      authUser: user && typeof user === 'object' ? user : null,
    });
  } catch {
    // Ignore invalidated extension context after reload
  }
}

function clearSession() {
  if (!canUseStorage()) return;
  try {
    chrome.storage.local.remove(['authToken', 'authUser']);
  } catch {
    // Ignore invalidated extension context after reload
  }
}

// 1. Check existing web app session in localStorage on load
try {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    let user = null;
    try {
      const rawUser = localStorage.getItem(USER_KEY);
      user = rawUser ? JSON.parse(rawUser) : null;
    } catch {
      user = null;
    }
    syncSession(token, user);
  }
} catch {
  // Ignore storage access errors
}

// 2. Listen for live login / logout messages from the same origin
window.addEventListener('message', (event) => {
  if (event.source !== window || event.origin !== window.location.origin) return;
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'JOBTRACK_AUTH_SYNC') {
    syncSession(data.token, data.user);
  } else if (data.type === 'JOBTRACK_AUTH_LOGOUT') {
    clearSession();
  }
});
