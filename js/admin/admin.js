import { sha256, verifyAdminPassword } from '../utils/crypto.js';
import { CONFIG } from '../config.js';
import { api } from '../utils/api.js';

let adminToken = null;

export function initAdminPanel() {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === '1') {
      e.preventDefault();
      showAdminLogin();
    }
  });

  document.getElementById('admin-login-form')?.addEventListener('submit', handleAdminLogin);
  document.getElementById('admin-close')?.addEventListener('click', closeAdmin);
  document.getElementById('admin-save-player')?.addEventListener('click', savePlayerEdit);

  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchAdminTab(tab.dataset.tab));
  });
}

function showAdminLogin() {
  if (adminToken) {
    showAdminPanel();
    return;
  }
  document.getElementById('admin-overlay').classList.remove('hidden');
  document.getElementById('admin-login-view').classList.remove('hidden');
  document.getElementById('admin-panel-view').classList.add('hidden');
}

async function handleAdminLogin(e) {
  e.preventDefault();
  const password = document.getElementById('admin-password').value;
  const valid = await verifyAdminPassword(password, CONFIG.ADMIN_HASH);

  if (!valid) {
    document.getElementById('admin-login-error').textContent = 'סיסמת מנהל שגויה.';
    return;
  }

  adminToken = CONFIG.ADMIN_HASH;
  showAdminPanel();
}

function showAdminPanel() {
  document.getElementById('admin-overlay').classList.remove('hidden');
  document.getElementById('admin-login-view').classList.add('hidden');
  document.getElementById('admin-panel-view').classList.remove('hidden');
}

function closeAdmin() {
  document.getElementById('admin-overlay').classList.add('hidden');
}

function switchAdminTab(tab) {
  document.querySelectorAll('.admin-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
  document.querySelectorAll('.admin-tab-content').forEach((c) => c.classList.toggle('hidden', c.dataset.tab !== tab));
}

async function savePlayerEdit() {
  const email = document.getElementById('admin-player-email').value.trim();
  const zuzim = document.getElementById('admin-player-zuzim').value;
  const fullXp = document.getElementById('admin-player-xp').value;
  const level = document.getElementById('admin-player-level').value;
  const msg = document.getElementById('admin-save-msg');

  try {
    await api.adminAction(adminToken, 'editPlayer', {
      targetEmail: email,
      updates: { Zuzim: Number(zuzim), FullXP: Number(fullXp), Level: Number(level) },
      note: 'Manual edit from admin panel',
    });
    msg.textContent = 'נשמר בהצלחה!';
    msg.className = 'success-msg';
  } catch (err) {
    msg.textContent = err.message;
    msg.className = 'error-msg';
  }
}

export async function hashForSetup(password) {
  return sha256(password);
}
