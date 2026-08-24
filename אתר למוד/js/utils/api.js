import { CONFIG } from '../config.js';

class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(action, payload = {}) {
  const url = CONFIG.GAS_WEB_APP_URL;
  if (!url || url.includes('YOUR_GOOGLE')) {
    throw new ApiError('נא להגדיר את כתובת Google Apps Script ב-config.js');
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...payload }),
  });

  const data = await response.json();
  if (!data.success) {
    throw new ApiError(data.error || 'שגיאה בשרת', response.status);
  }
  return data;
}

export const api = {
  initSchema: () => request('initSchema'),
  register: (user) => request('register', { user }),
  login: (email, passwordHash) => request('login', { email, passwordHash }),
  resetPassword: (payload) => request('resetPassword', payload),
  getPlayer: (email) => request('getPlayer', { email }),
  updatePlayer: (email, updates) => request('updatePlayer', { email, updates }),
  getContent: (sugyaId) => request('getContent', { sugyaId }),
  getDictionary: (sugyaId) => request('getDictionary', { sugyaId }),
  submitQuiz: (payload) => request('submitQuiz', payload),
  adminAction: (token, adminAction, data) =>
    request('adminAction', { adminToken: token, adminAction, data }),
  getLeaderboard: (type) => request('getLeaderboard', { type }),
  getShopItems: () => request('getShopItems'),
  purchaseItem: (payload) => request('purchaseItem', payload),
  placeBuilding: (payload) => request('placeBuilding', payload),
};

export { ApiError };
