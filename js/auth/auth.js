import { sha256 } from '../utils/crypto.js';
import { api, ApiError } from '../utils/api.js';
import { CONFIG } from '../config.js';

const STATUS_MESSAGES = [
  'בודק זמינות שם משתמש...',
  'מכין מגרש בעיר...',
  'מקים בית מידרש...',
  'מאשר הרשאות כניסה...',
  'אישור מערכת הושלם!',
];

let currentPlayer = null;

export function getCurrentPlayer() {
  return currentPlayer;
}

export function setCurrentPlayer(player) {
  currentPlayer = player;
  if (player) {
    sessionStorage.setItem('tg_player_email', player.Email);
  }
}

export function initAuth(onLoginSuccess) {
  setupTabs();
  document.getElementById('register-form').addEventListener('submit', (e) => handleRegister(e, onLoginSuccess));
  document.getElementById('login-form').addEventListener('submit', (e) => handleLogin(e, onLoginSuccess));
  document.getElementById('reset-form').addEventListener('submit', handleResetPassword);
  document.getElementById('show-login').addEventListener('click', () => showAuthTab('login'));
  document.getElementById('show-register').addEventListener('click', () => showAuthTab('register'));
  document.getElementById('show-reset').addEventListener('click', () => showAuthTab('reset'));
  document.getElementById('back-to-login').addEventListener('click', () => showAuthTab('login'));

  const savedEmail = sessionStorage.getItem('tg_player_email');
  if (savedEmail) {
    tryAutoLogin(savedEmail, onLoginSuccess);
  }
}

function setupTabs() {
  showAuthTab('register');
}

function showAuthTab(tab) {
  ['register', 'login', 'reset'].forEach((t) => {
    document.getElementById(`${t}-panel`).classList.toggle('hidden', t !== tab);
  });
}

async function handleRegister(e, onLoginSuccess) {
  e.preventDefault();
  clearError('register-error');

  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const firstName = document.getElementById('reg-firstname').value.trim();
  const lastName = document.getElementById('reg-lastname').value.trim();
  const displayUsername = document.getElementById('reg-username').value.trim();
  const securityQuestion = document.getElementById('reg-security-q').value.trim();
  const securityAnswer = document.getElementById('reg-security-a').value.trim();

  if (!email || !password || !firstName || !lastName || !displayUsername) {
    showError('register-error', 'נא למלא את כל השדות.');
    return;
  }

  const passwordHash = await sha256(password);
  const securityAnswerHash = await sha256(securityAnswer.toLowerCase());

  await runVerificationTimer(async () => {
    try {
      const result = await api.register({
        email,
        passwordHash,
        firstName,
        lastName,
        displayUsername,
        securityQuestion,
        securityAnswerHash,
      });
      showWelcomeModal(result.player, () => {
        setCurrentPlayer(result.player);
        onLoginSuccess(result.player);
      });
    } catch (err) {
      showError('register-error', err.message);
    }
  });
}

async function handleLogin(e, onLoginSuccess) {
  e.preventDefault();
  clearError('login-error');

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const passwordHash = await sha256(password);

  try {
    const result = await api.login(email, passwordHash);
    setCurrentPlayer(result.player);
    onLoginSuccess(result.player);
  } catch (err) {
    showError('login-error', err.message);
  }
}

async function handleResetPassword(e) {
  e.preventDefault();
  clearError('reset-error');

  const email = document.getElementById('reset-email').value.trim();
  const answer = document.getElementById('reset-answer').value.trim();
  const newPassword = document.getElementById('reset-new-password').value;

  try {
    await api.resetPassword({
      email,
      securityAnswerHash: await sha256(answer.toLowerCase()),
      newPasswordHash: await sha256(newPassword),
    });
    showError('reset-error', 'הסיסמה עודכנה! ניתן להתחבר.');
    document.getElementById('reset-error').classList.remove('error-msg');
    document.getElementById('reset-error').classList.add('success-msg');
    setTimeout(() => showAuthTab('login'), 2000);
  } catch (err) {
    showError('reset-error', err.message);
  }
}

async function tryAutoLogin(email, onLoginSuccess) {
  try {
    const result = await api.getPlayer(email);
    if (result.player) {
      setCurrentPlayer(result.player);
      onLoginSuccess(result.player);
    }
  } catch {
    sessionStorage.removeItem('tg_player_email');
  }
}

function runVerificationTimer(callback) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('verification-overlay');
    const fill = document.getElementById('verify-progress');
    const status = document.getElementById('verify-status');
    overlay.classList.remove('hidden');

    const duration =
      CONFIG.VERIFICATION_MIN_MS +
      Math.random() * (CONFIG.VERIFICATION_MAX_MS - CONFIG.VERIFICATION_MIN_MS);
    const start = Date.now();
    let msgIndex = 0;

    status.textContent = STATUS_MESSAGES[0];
    const msgInterval = setInterval(() => {
      msgIndex = Math.min(msgIndex + 1, STATUS_MESSAGES.length - 1);
      status.textContent = STATUS_MESSAGES[msgIndex];
    }, duration / STATUS_MESSAGES.length);

    const progressInterval = setInterval(() => {
      const pct = Math.min(((Date.now() - start) / duration) * 100, 100);
      fill.style.width = pct + '%';
    }, 100);

    setTimeout(async () => {
      clearInterval(msgInterval);
      clearInterval(progressInterval);
      fill.style.width = '100%';
      status.textContent = STATUS_MESSAGES[STATUS_MESSAGES.length - 1];
      await new Promise((r) => setTimeout(r, 600));
      overlay.classList.add('hidden');
      await callback();
      resolve();
    }, duration);
  });
}

function showWelcomeModal(player, onStart) {
  const modal = document.getElementById('welcome-modal');
  document.getElementById('welcome-name').textContent = player.DisplayUsername || player.FirstName;
  document.getElementById('welcome-rank').textContent = `דרגה 1 — ${player.HonorTitle || 'צורבא מרבנן'}`;
  document.getElementById('welcome-key').textContent = '🔑 מפתח לעיר הוקצה בהצלחה';
  modal.classList.remove('hidden');

  document.getElementById('start-learning-btn').onclick = () => {
    modal.classList.add('hidden');
    onStart();
  };
}

function showError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.classList.remove('hidden');
  el.classList.add('error-msg');
  el.classList.remove('success-msg');
}

function clearError(id) {
  const el = document.getElementById(id);
  el.textContent = '';
  el.classList.add('hidden');
}

export { ApiError };
