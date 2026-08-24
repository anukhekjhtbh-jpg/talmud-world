import { initAuth, getCurrentPlayer } from './auth/auth.js';
import { initLearning } from './learning/gemara.js';
import { initTown, resizeTown, getHouseCount } from './game/town.js';
import { initXpSystem, spendZuzim, updateHud, setBuildingCounts } from './game/xp-system.js';
import { initAdminPanel } from './admin/admin.js';
import { api } from './utils/api.js';

window.talmudGame = { onHouseBuilt: null };

function showScreen(id) {
  document.getElementById('auth-screen').style.display = id === 'auth' ? 'flex' : 'none';
  const game = document.getElementById('game-screen');
  game.style.display = id === 'game' ? 'flex' : 'none';
}

function enterGame(player) {
  showScreen('game');
  updatePlayerHud(player);
  initNavigation();
  initLearning(handleQuizReward);
  initTown(openBeitMidrashInterior);

  const judaica = JSON.parse(player.JudaicaItemsJSON || '[]');
  initXpSystem(getHouseCount(), judaica.length, renderHud);

  window.talmudGame.onHouseBuilt = (cost) => {
    spendZuzim(cost);
    setBuildingCounts(getHouseCount(), judaica.length);
    updateHud();
  };

  setTimeout(() => resizeTown(), 100);
}

function updatePlayerHud(player) {
  renderHud({
    zuzim: Number(player.Zuzim) || 0,
    level: Number(player.Level) || 1,
    fullXp: Number(player.FullXP) || 0,
    microXp: Number(player.MicroXP) || 0,
    needed: 0,
    xpPct: 0,
    microPct: 0,
    honorTitle: player.HonorTitle || 'צורבא מרבנן',
    displayName: player.DisplayUsername || player.FirstName,
    isTanna: Number(player.Level) >= 70,
    microXpPerMin: 15,
  });
  updateHud();
}

function renderHud(data) {
  const nameEl = document.getElementById('hud-name');
  nameEl.textContent = data.displayName;
  nameEl.className = 'hud-player-name' + (data.isTanna ? ' tanna-crown crown-effect' : '');

  document.getElementById('hud-rank').textContent = `דרגה ${data.level} — ${data.honorTitle}`;
  document.getElementById('hud-zuzim').textContent = data.zuzim;
  document.getElementById('xp-bar-fill').style.width = data.xpPct + '%';
  document.getElementById('micro-xp-bar-fill').style.width = data.microPct + '%';
  document.getElementById('xp-label').textContent =
    data.level >= 70
      ? 'תנא — רמה מקסימלית!'
      : `XP: ${data.fullXp} / ${data.needed} | Micro: ${data.microXp}/1000 (+${data.microXpPerMin}/דק)`;
}

function handleQuizReward(reward, newZuzim) {
  const player = getCurrentPlayer();
  if (!player) return;
  player.Zuzim = newZuzim ?? Number(player.Zuzim) + reward;
  document.getElementById('hud-zuzim').textContent = player.Zuzim;
  updateHud();
}

function initNavigation() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
      document.getElementById(`panel-${btn.dataset.panel}`).classList.add('active');
      if (btn.dataset.panel === 'town') setTimeout(() => resizeTown(), 50);
    });
  });
  document.querySelector('.nav-btn[data-panel="town"]').click();
}

function openBeitMidrashInterior() {
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
  document.getElementById('panel-beit-midrash').classList.add('active');
  loadBeitMidrashShop();
}

async function loadBeitMidrashShop() {
  const grid = document.getElementById('judaica-grid');
  grid.innerHTML = '<p>טוען חנות...</p>';

  let items = [];
  try {
    const res = await api.getShopItems();
    items = res.items;
  } catch {
    items = [
      { itemKey: 'bookcase_oak', nameHe: 'ארון ספרים', iconEmoji: '📚', baseCostZuzim: 120, microXpBonus: 5 },
      { itemKey: 'shas_set', nameHe: 'סט ש"ס', iconEmoji: '📖', baseCostZuzim: 300, microXpBonus: 5 },
      { itemKey: 'study_bench', nameHe: 'שולחן לימוד', iconEmoji: '🪑', baseCostZuzim: 80, microXpBonus: 5 },
      { itemKey: 'menorah_brass', nameHe: 'מנורת נחושת', iconEmoji: '🕎', baseCostZuzim: 150, microXpBonus: 5 },
    ];
  }

  grid.innerHTML = '';
  items.forEach((item) => {
    const slot = document.createElement('div');
    slot.className = 'judaica-slot';
    slot.innerHTML = `<span class="emoji">${item.iconEmoji}</span><span class="name">${item.nameHe}</span><span class="name">${item.baseCostZuzim} זוז</span>`;
    slot.addEventListener('click', () => purchaseJudaica(item));
    grid.appendChild(slot);
  });

  const player = getCurrentPlayer();
  const owned = JSON.parse(player?.JudaicaItemsJSON || '[]');
  owned.forEach((o) => {
    const slot = document.createElement('div');
    slot.className = 'judaica-slot';
    slot.style.borderStyle = 'solid';
    slot.innerHTML = `<span class="emoji">✅</span><span class="name">${o.itemKey}</span>`;
    grid.appendChild(slot);
  });
}

async function purchaseJudaica(item) {
  const player = getCurrentPlayer();
  if (!player) return;
  if (Number(player.Zuzim) < item.baseCostZuzim) {
    alert('אין מספיק זוזים');
    return;
  }

  try {
    await api.purchaseItem({
      email: player.Email,
      itemKey: item.itemKey,
      cost: item.baseCostZuzim,
    });
  } catch {
    spendZuzim(item.baseCostZuzim);
  }

  const owned = JSON.parse(player.JudaicaItemsJSON || '[]');
  owned.push({ itemKey: item.itemKey });
  player.JudaicaItemsJSON = JSON.stringify(owned);
  setBuildingCounts(getHouseCount(), owned.length);
  updateHud();
  loadBeitMidrashShop();
}

document.addEventListener('DOMContentLoaded', () => {
  initAuth(enterGame);
  initAdminPanel();
  showScreen('auth');
});
