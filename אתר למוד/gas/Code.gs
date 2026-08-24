/**
 * TalmudGame — Google Apps Script Web App API
 */

var ADMIN_HASH = 'ec0537fbd8692790bd5e8211b51829e578c7fb1b151b72e0fa822607ea6e73c8';

function doGet(e) {
  return jsonResponse_({ success: true, message: 'TalmudGame API is running.' });
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var action = body.action;
    var result;

    switch (action) {
      case 'initSchema':
        result = initializeDatabase();
        return jsonResponse_({ success: true, message: result });
      case 'register':
        return jsonResponse_(handleRegister_(body.user));
      case 'login':
        return jsonResponse_(handleLogin_(body.email, body.passwordHash));
      case 'resetPassword':
        return jsonResponse_(handleResetPassword_(body));
      case 'getPlayer':
        return jsonResponse_(handleGetPlayer_(body.email));
      case 'updatePlayer':
        return jsonResponse_(handleUpdatePlayer_(body.email, body.updates));
      case 'getContent':
        return jsonResponse_(handleGetContent_(body.sugyaId));
      case 'getDictionary':
        return jsonResponse_(handleGetDictionary_(body.sugyaId));
      case 'submitQuiz':
        return jsonResponse_(handleSubmitQuiz_(body));
      case 'adminAction':
        return jsonResponse_(handleAdminAction_(body));
      case 'getLeaderboard':
        return jsonResponse_(handleGetLeaderboard_(body.type));
      case 'getShopItems':
        return jsonResponse_(handleGetShopItems_());
      case 'purchaseItem':
        return jsonResponse_(handlePurchaseItem_(body));
      case 'placeBuilding':
        return jsonResponse_(handlePlaceBuilding_(body));
      default:
        return jsonResponse_({ success: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonResponse_({ success: false, error: String(err.message || err) });
  }
}

function handleRegister_(user) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var existing = findRowByEmail_(sheet, 0, user.email);
  if (existing) {
    return { success: false, error: 'כתובת האימייל כבר רשומה במערכת.' };
  }

  var usernameTaken = sheet.getDataRange().getValues().some(function (row, i) {
    return i > 0 && String(row[4]).toLowerCase() === String(user.displayUsername).toLowerCase();
  });
  if (usernameTaken) {
    return { success: false, error: 'שם המשתמש כבר תפוס.' };
  }

  var now = new Date().toISOString();
  var row = [
    user.email,
    user.passwordHash,
    user.firstName,
    user.lastName,
    user.displayUsername,
    50, // initial Zuzim
    0,  // FullXP
    0,  // MicroXP
    1,  // Level
    0,  // Streak
    1,  // StreakTier
    user.securityQuestion || 'מה שם העיר שבה נולדת?',
    user.securityAnswerHash || '',
    0,  // Warehouses (unlocked at level 4)
    JSON.stringify([{ type: 'beitMidrash', section: 0, plot: 0 }]),
    JSON.stringify([{ section: 0, plots: [0, 1, 2, 3] }]),
    JSON.stringify([]),
    JSON.stringify([]),
    now,
    now,
    0,  // TotalQuizAccuracy
    0,  // QuizCount
    'צורבא מרבנן'
  ];

  sheet.appendRow(row);
  return { success: true, player: rowToObject_('Players', row) };
}

function handleLogin_(email, passwordHash) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var found = findRowByEmail_(sheet, 0, email);
  if (!found || String(found.data[1]) !== String(passwordHash)) {
    return { success: false, error: 'אימייל או סיסמה שגויים.' };
  }
  sheet.getRange(found.rowIndex, 19).setValue(new Date().toISOString());
  return { success: true, player: rowToObject_('Players', found.data) };
}

function handleResetPassword_(body) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var found = findRowByEmail_(sheet, 0, body.email);
  if (!found) {
    return { success: false, error: 'משתמש לא נמצא.' };
  }
  if (String(found.data[12]) !== String(body.securityAnswerHash)) {
    return { success: false, error: 'תשובת האבטחה שגויה.' };
  }
  sheet.getRange(found.rowIndex, 2).setValue(body.newPasswordHash);
  return { success: true, message: 'הסיסמה עודכנה בהצלחה.' };
}

function handleGetPlayer_(email) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var found = findRowByEmail_(sheet, 0, email);
  if (!found) return { success: false, error: 'שחקן לא נמצא.' };
  return { success: true, player: rowToObject_('Players', found.data) };
}

function handleUpdatePlayer_(email, updates) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var found = findRowByEmail_(sheet, 0, email);
  if (!found) return { success: false, error: 'שחקן לא נמצא.' };

  var headers = SCHEMA.Players;
  Object.keys(updates).forEach(function (key) {
    var col = headers.indexOf(key);
    if (col >= 0) {
      sheet.getRange(found.rowIndex, col + 1).setValue(updates[key]);
    }
  });

  var refreshed = findRowByEmail_(sheet, 0, email);
  return { success: true, player: rowToObject_('Players', refreshed.data) };
}

function handleGetContent_(sugyaId) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Content');
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var cards = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (String(row[0]).indexOf(sugyaId || 'sugya_001') === 0 && String(row[14]) === 'TRUE') {
      var card = {};
      headers.forEach(function (h, j) { card[h] = row[j]; });
      try { card.QuizOptionsJSON = JSON.parse(card.QuizOptionsJSON || '[]'); } catch (e) { card.QuizOptionsJSON = []; }
      cards.push(card);
    }
  }

  cards.sort(function (a, b) { return Number(a.CardOrder) - Number(b.CardOrder); });
  return { success: true, cards: cards, sugyaId: sugyaId || 'sugya_001' };
}

function handleGetDictionary_(sugyaId) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Dictionary');
  var data = sheet.getDataRange().getValues();
  var entries = [];

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(sugyaId || 'sugya_001')) {
      entries.push({
        Word: data[i][1],
        LiteralTranslation: data[i][2],
        SchottensteinNote: data[i][3],
        RootWord: data[i][4],
        ImageURL: data[i][5],
      });
    }
  }
  return { success: true, entries: entries };
}

function handleSubmitQuiz_(payload) {
  var email = payload.email;
  var correct = payload.correct === true;
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var found = findRowByEmail_(sheet, 0, email);
  if (!found) return { success: false, error: 'שחקן לא נמצא.' };

  var player = rowToObject_('Players', found.data);
  var zuzim = Number(player.Zuzim) || 0;
  var level = Number(player.Level) || 1;
  var streakTier = Number(player.StreakTier) || 1;
  var reward = payload.reward || 10;

  if (correct) {
    zuzim += reward;
    var quizCount = Number(player.QuizCount) + 1;
    var accuracy = ((Number(player.TotalQuizAccuracy) * (quizCount - 1)) + 100) / quizCount;
    sheet.getRange(found.rowIndex, 7).setValue(Number(player.FullXP));
    sheet.getRange(found.rowIndex, 6).setValue(zuzim);
    sheet.getRange(found.rowIndex, 21).setValue(accuracy);
    sheet.getRange(found.rowIndex, 22).setValue(quizCount);
  }

  return {
    success: true,
    correct: correct,
    zuzimEarned: correct ? reward : 0,
    newZuzim: zuzim,
  };
}

function handleAdminAction_(body) {
  if (String(body.adminToken) !== ADMIN_HASH) {
    return { success: false, error: 'גישת מנהל נדחתה.' };
  }

  var logSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('AdminLogs');
  logSheet.appendRow([
    Utilities.getUuid(),
    new Date().toISOString(),
    body.adminAction,
    body.data && body.data.targetEmail || '',
    JSON.stringify(body.data || {}),
    body.data && body.data.note || ''
  ]);

  if (body.adminAction === 'editPlayer') {
    return handleUpdatePlayer_(body.data.targetEmail, body.data.updates);
  }
  if (body.adminAction === 'addContent') {
    var contentSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Content');
    contentSheet.appendRow(body.data.row);
    return { success: true, message: 'תוכן נוסף.' };
  }

  return { success: true, message: 'פעולת מנהל בוצעה.' };
}

function handleGetLeaderboard_(type) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Leaderboards');
  var data = sheet.getDataRange().getValues();
  var entries = [];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][3]) === String(type)) {
      entries.push({ email: data[i][1], username: data[i][2], score: data[i][4] });
    }
  }
  entries.sort(function (a, b) { return Number(b.score) - Number(a.score); });
  return { success: true, entries: entries.slice(0, 50) };
}

function handleGetShopItems_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('BeitMidrashShop');
  var data = sheet.getDataRange().getValues();
  var items = [];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][8]) === 'TRUE') {
      items.push({
        itemKey: data[i][0], nameHe: data[i][1], category: data[i][2],
        baseCostZuzim: Number(data[i][3]), microXpBonus: Number(data[i][4]),
        iconEmoji: data[i][5], minLevel: Number(data[i][6]), description: data[i][7],
      });
    }
  }
  return { success: true, items: items };
}

function handlePurchaseItem_(payload) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var found = findRowByEmail_(sheet, 0, payload.email);
  if (!found) return { success: false, error: 'שחקן לא נמצא.' };

  var player = rowToObject_('Players', found.data);
  var cost = Number(payload.cost) || 0;
  var zuzim = Number(player.Zuzim) || 0;
  if (zuzim < cost) return { success: false, error: 'אין מספיק זוזים.' };

  var items = JSON.parse(player.JudaicaItemsJSON || '[]');
  items.push({ itemKey: payload.itemKey, purchasedAt: new Date().toISOString() });

  sheet.getRange(found.rowIndex, 6).setValue(zuzim - cost);
  sheet.getRange(found.rowIndex, 17).setValue(JSON.stringify(items));
  return { success: true, zuzim: zuzim - cost, items: items };
}

function handlePlaceBuilding_(payload) {
  var buildingsSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Buildings');
  buildingsSheet.appendRow([
    Utilities.getUuid(),
    payload.email,
    payload.type,
    payload.sectionIndex,
    payload.plotIndex,
    1,
    new Date().toISOString()
  ]);
  return { success: true, message: 'מבנה הוצב בהצלחה.' };
}
