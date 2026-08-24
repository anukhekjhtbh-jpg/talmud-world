/**
 * TalmudGame — Client Configuration
 */
export const CONFIG = {
  GAS_WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbwytzju8rwj8Zeks1AfetkQatZrTEZG7DNXegxugITGHJVwnDj7AlWIjlcjNIKPUYQM/exec',

  ADMIN_HASH: 'ec0537fbd8692790bd5e8211b51829e578c7fb1b151b72e0fa822607ea6e73c8',

  VERIFICATION_MIN_MS: 15000,
  VERIFICATION_MAX_MS: 20000,

  MICRO_XP_PER_FULL_XP: 1000,
  HOUSE_MICRO_XP_PER_MIN: 25,
  BEIT_MIDRASH_BASE_MICRO_XP_PER_MIN: 15,
  JUDAICA_UPGRADE_MICRO_XP_PER_MIN: 5,

  MAX_LEVEL: 70,
  LEVEL_70_XP: 1500,
  CITY_UNLOCK_EVERY_LEVELS: 5,
  BUILDINGS_PER_SECTION: 4,

  HEBCAL_API: 'https://www.hebcal.com/shabbat?cfg=json&geo=city&city=Jerusalem&country=IL',

  HONOR_TIERS: [
    { min: 1, max: 14, title: 'צורבא מרבנן' },
    { min: 15, max: 28, title: 'מתמיד' },
    { min: 29, max: 42, title: 'בקיא' },
    { min: 43, max: 56, title: 'תלמיד חכם' },                                                                                                                                                                                                                      
    { min: 57, max: 69, title: 'אור להאיר' },
    { min: 70, max: 70, title: 'תנא' },
  ],
};

// הגדרה גלובלית בדפדפן למניעת שגיאות טעינה
if (typeof window !== 'undefined') {
  window.CONFIG = CONFIG;
  window.GAS_WEB_APP_URL = CONFIG.GAS_WEB_APP_URL;
  window.API_URL = CONFIG.GAS_WEB_APP_URL;
}
