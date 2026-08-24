import { CONFIG } from '../config.js';
import {
  requiredXP,
  getHonorTitle,
  calcMicroXpPerMinute,
  microXpToProgress,
} from '../utils/xp-formulas.js';
import { api } from '../utils/api.js';
import { getCurrentPlayer, setCurrentPlayer } from '../auth/auth.js';

let microXpTimer = null;
let houseCount = 0;
let judaicaCount = 0;
let onUpdateUI = null;

export function initXpSystem(houses, judaica, updateCallback) {
  houseCount = houses;
  judaicaCount = judaica;
  onUpdateUI = updateCallback;
  startMicroXpGeneration();
  updateHud();
}

export function setBuildingCounts(houses, judaica) {
  houseCount = houses;
  judaicaCount = judaica;
}

function startMicroXpGeneration() {
  if (microXpTimer) clearInterval(microXpTimer);

  microXpTimer = setInterval(async () => {
    const player = getCurrentPlayer();
    if (!player) return;

    const rate = calcMicroXpPerMinute(houseCount, judaicaCount);
    let microXp = Number(player.MicroXP) + rate;
    let fullXp = Number(player.FullXP);
    let level = Number(player.Level);

    while (microXp >= CONFIG.MICRO_XP_PER_FULL_XP) {
      microXp -= CONFIG.MICRO_XP_PER_FULL_XP;
      fullXp += 1;
      playOrbSound();

      const needed = requiredXP(level);
      if (fullXp >= needed && level < CONFIG.MAX_LEVEL) {
        fullXp -= needed;
        level += 1;
        playLevelUpSound();
      }
    }

    const honorTitle = getHonorTitle(level);
    const updates = {
      MicroXP: microXp,
      FullXP: fullXp,
      Level: level,
      HonorTitle: honorTitle,
    };

    player.MicroXP = microXp;
    player.FullXP = fullXp;
    player.Level = level;
    player.HonorTitle = honorTitle;
    setCurrentPlayer(player);

    try {
      await api.updatePlayer(player.Email, updates);
    } catch { /* demo/offline */ }

    updateHud();
  }, 60000);
}

export function addZuzim(amount) {
  const player = getCurrentPlayer();
  if (!player) return;
  player.Zuzim = Number(player.Zuzim) + amount;
  setCurrentPlayer(player);
  try { api.updatePlayer(player.Email, { Zuzim: player.Zuzim }); } catch { /* */ }
  updateHud();
}

export function spendZuzim(amount) {
  const player = getCurrentPlayer();
  if (!player || Number(player.Zuzim) < amount) return false;
  player.Zuzim = Number(player.Zuzim) - amount;
  setCurrentPlayer(player);
  try { api.updatePlayer(player.Email, { Zuzim: player.Zuzim }); } catch { /* */ }
  updateHud();
  return true;
}

export function updateHud() {
  const player = getCurrentPlayer();
  if (!player || !onUpdateUI) return;

  const level = Number(player.Level) || 1;
  const fullXp = Number(player.FullXP) || 0;
  const microXp = Number(player.MicroXP) || 0;
  const needed = requiredXP(level);
  const xpPct = level >= CONFIG.MAX_LEVEL ? 100 : (fullXp / needed) * 100;
  const microPct = microXpToProgress(microXp) * 100;

  onUpdateUI({
    zuzim: Number(player.Zuzim) || 0,
    level,
    fullXp,
    microXp,
    needed,
    xpPct,
    microPct,
    honorTitle: player.HonorTitle || getHonorTitle(level),
    displayName: player.DisplayUsername || player.FirstName,
    isTanna: level >= CONFIG.MAX_LEVEL,
    microXpPerMin: calcMicroXpPerMinute(houseCount, judaicaCount),
  });
}

function playOrbSound() {
  playTone(880, 0.15, 'sine');
  setTimeout(() => playTone(1100, 0.1, 'sine'), 80);
}

function playLevelUpSound() {
  [523, 659, 784, 1047].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.2, 'square'), i * 120);
  });
}

function playTone(freq, duration, type = 'sine') {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch { /* audio blocked */ }
}

export function destroyXpSystem() {
  if (microXpTimer) clearInterval(microXpTimer);
}
