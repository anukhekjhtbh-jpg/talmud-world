import { CONFIG } from '../config.js';

/** XP required to advance FROM this level TO the next. */
export function requiredXP(level) {
  if (level >= CONFIG.MAX_LEVEL) return CONFIG.LEVEL_70_XP;
  return Math.floor(3 + Math.pow(level - 1, 1.7) * 2.2);
}

export function getHonorTitle(level) {
  const tier = CONFIG.HONOR_TIERS.find((t) => level >= t.min && level <= t.max);
  return tier ? tier.title : 'צורבא מרבנן';
}

export function getUnlockedSections(level) {
  return Math.max(1, Math.floor(level / CONFIG.CITY_UNLOCK_EVERY_LEVELS) + 1);
}

/** Dynamic Zuz reward scaled by level and streak multiplier. */
export function calcQuizReward(level, streakTier = 1, isBoss = false) {
  const base = isBoss ? 50 : 10;
  const levelScale = 1 + level * 0.05;
  const streakMult = 1 + (streakTier - 1) * 0.15;
  return Math.floor(base * levelScale * streakMult);
}

/** Dynamic building cost scaled by level and honor tier. */
export function calcBuildingCost(type, level) {
  const bases = { house: 100, store: 250, factory: 500, beitMidrashUpgrade: 75 };
  const base = bases[type] || 100;
  const tierMult = 1 + Math.floor((level - 1) / 14) * 0.2;
  return Math.floor(base * tierMult * (1 + level * 0.03));
}

/** Passive Micro-XP per minute from buildings and Judaica. */
export function calcMicroXpPerMinute(houseCount, judaicaCount) {
  const fromHouses = houseCount * CONFIG.HOUSE_MICRO_XP_PER_MIN;
  const fromBeitMidrash =
    CONFIG.BEIT_MIDRASH_BASE_MICRO_XP_PER_MIN +
    judaicaCount * CONFIG.JUDAICA_UPGRADE_MICRO_XP_PER_MIN;
  return fromHouses + fromBeitMidrash;
}

export function microXpToProgress(microXp) {
  return (microXp % CONFIG.MICRO_XP_PER_FULL_XP) / CONFIG.MICRO_XP_PER_FULL_XP;
}
