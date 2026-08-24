/**
 * TalmudGame — Google Sheets Database Schema
 * Run initializeDatabase() once from the Apps Script editor.
 */

var SCHEMA = {
  Players: [
    'Email', 'PasswordHash', 'FirstName', 'LastName', 'DisplayUsername',
    'Zuzim', 'FullXP', 'MicroXP', 'Level', 'Streak', 'StreakTier',
    'SecurityQuestion', 'SecurityAnswerHash', 'Warehouses',
    'OwnedBuildingsJSON', 'OwnedPlotsJSON', 'JudaicaItemsJSON',
    'BadgesJSON', 'LastLogin', 'CreatedAt', 'TotalQuizAccuracy',
    'QuizCount', 'HonorTitle'
  ],
  Content: [
    'ContentID', 'Masechet', 'Perek', 'Daf', 'SugyaOrder', 'CardOrder',
    'GemaraText', 'IsAggadah', 'VideoDriveLink', 'QuizQuestion',
    'QuizOptionsJSON', 'QuizCorrectIndex', 'ImageURL', 'PDFExamLink', 'Active'
  ],
  Dictionary: [
    'SugyaID', 'Word', 'LiteralTranslation', 'SchottensteinNote',
    'RootWord', 'ImageURL'
  ],
  Buildings: [
    'BuildingID', 'PlayerEmail', 'Type', 'SectionIndex', 'PlotIndex',
    'Level', 'PlacedAt'
  ],
  Inventory: [
    'ItemID', 'PlayerEmail', 'ItemKey', 'Quantity', 'Source', 'AcquiredAt'
  ],
  Orders: [
    'OrderID', 'PlayerEmail', 'ProductName', 'BrandLabel', 'CostZuzim',
    'OrderedAt', 'DeliverAt', 'Status'
  ],
  Leaderboards: [
    'EntryID', 'PlayerEmail', 'DisplayUsername', 'BoardType', 'Score',
    'WeekStart', 'UpdatedAt'
  ],
  BeitMidrashShop: [
    'ItemKey', 'NameHe', 'Category', 'BaseCostZuzim', 'MicroXPBonus',
    'IconEmoji', 'MinLevel', 'Description', 'Active'
  ],
  AdminLogs: [
    'LogID', 'Timestamp', 'Action', 'TargetEmail', 'DetailsJSON', 'AdminNote'
  ],
  VendorStock: [
    'ItemKey', 'NameHe', 'BasePriceZuzim', 'DailyCap', 'StockRemaining',
    'MinHonorTier', 'Active'
  ]
};

function initializeDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SCHEMA).forEach(function (sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    var headers = SCHEMA[sheetName];
    var existing = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (existing.join('') === '') {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#f3e5ab');
      sheet.setFrozenRows(1);
    }
  });
  seedBeitMidrashShop_();
  seedSampleContent_();
  seedVendorStock_();
  return 'Database initialized with ' + Object.keys(SCHEMA).length + ' tabs.';
}

function seedBeitMidrashShop_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('BeitMidrashShop');
  if (sheet.getLastRow() > 1) return;
  var items = [
    ['bookcase_oak', 'ארון ספרים מעץ אלון', 'furniture', 120, 5, '📚', 1, 'ארון ספרים לספרי קודש', 'TRUE'],
    ['shas_set', 'סט ש"ס מלא', 'books', 300, 5, '📖', 4, 'ש"ס בכריכה מהודרת', 'TRUE'],
    ['study_bench', 'שולחן לימוד', 'furniture', 80, 5, '🪑', 1, 'שולחן עץ ללימוד', 'TRUE'],
    ['menorah_brass', 'מנורת נחושת', 'decor', 150, 5, '🕎', 7, 'מנורה מבריקה', 'TRUE'],
    ['parochet_velvet', 'פרוכת קטיפה', 'decor', 200, 5, '🟥', 10, 'פרוכת מהודרת לפני ארון', 'TRUE'],
    ['gemara_aramaic', 'גמרא בערבית', 'books', 90, 5, '📜', 1, 'מסכת ללימוד', 'TRUE'],
    ['tanakh_set', 'סט תנ"ך', 'books', 110, 5, '📗', 3, 'תנ"ך שלושה חלקים', 'TRUE'],
    ['shtender', 'עמד', 'furniture', 60, 5, '🗄️', 1, 'עמד לעמידה בלימוד', 'TRUE'],
  ];
  sheet.getRange(2, 1, items.length + 1, items[0].length).setValues(items);
}

function seedSampleContent_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Content');
  if (sheet.getLastRow() > 1) return;
  var rows = [
    [
      'sugya_001_1', 'ברכות', 'ב', 'ב', 1, 1,
      'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע בָּעַרְבִית? מִשָּׁעָה שֶׁהַכֹּהֲנִים נִכְנָסִים לֶאֱכֹל בִּתְרוּמָתָן.',
      'FALSE', '', 'מתי קורין את שמע בערב?', '["משעה שהכהנים נכנסים לאכול בתרומתן","מחצות הלילה","משעלה עמוד השחר","מהנץ החמה"]',
      0, '', '', 'TRUE'
    ],
    [
      'sugya_001_2', 'ברכות', 'ב', 'ב', 1, 2,
      'עַד סוֹף הָאַשְׁמוּרָה הָרִאשׁוֹנָה, דִּבְרֵי רַבִּי אֱלִיעֶזֶר. וַחֲכָמִים אוֹמְרִים: עַד חֲצוֹת.',
      'FALSE', '', 'עד מתי לפי רבי אליעזר?', '["עד סוף האשמורה הראשונה","עד חצות","עד עלות השחר","עד הנץ"]',
      0, '', '', 'TRUE'
    ],
    [
      'sugya_001_3', 'ברכות', 'ב', 'ב', 1, 3,
      'רַבָּן גַּמְלִיאֵל אוֹמֵר: עַד שֶׁיַּעֲלֶה עַמּוּד הַשַּׁחַר. מַעֲשֶׂה וּבָאוּ בָנָיו מִבֵּית הַמִּשְׁתֶּה.',
      'TRUE', 'https://drive.google.com/file/d/SAMPLE_VIDEO_ID/view', 'מה אומר רבן גמליאל?', '["עד חצות","עד עלות השחר","עד הנץ","עד סוף האשמורה"]',
      1, '', '', 'TRUE'
    ],
  ];
  sheet.getRange(2, 1, rows.length + 1, rows[0].length).setValues(rows);

  var dict = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Dictionary');
  var dictRows = [
    ['sugya_001', 'מֵאֵימָתַי', 'מאימתי / מתי', 'שאלת זמן — מתי מתחיל זמן ק"ש', 'אימתי', ''],
    ['sugya_001', 'קוֹרִין', 'קורין / קוראים', 'קריאת שמע — לקרוא', 'קרה', ''],
    ['sugya_001', 'בִּתְרוּמָתָן', 'בתרומתן', 'תרומה — מתנת כהנים מהמזבח', 'תרומה', ''],
    ['sugya_001', 'אַשְׁמוּרָה', 'אשמורה', 'שמורת הלילה — שליש מהלילה', 'שמר', ''],
  ];
  dict.getRange(2, 1, dictRows.length + 1, dictRows[0].length).setValues(dictRows);
}

function seedVendorStock_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('VendorStock');
  if (sheet.getLastRow() > 1) return;
  var rows = [
    ['wood_plank', 'קרש עץ', 15, 50, 50, 1, 'TRUE'],
    ['brass_ingot', 'מקשה נחושת', 25, 30, 30, 1, 'TRUE'],
    ['velvet_roll', 'גליל קטיפה', 40, 20, 20, 2, 'TRUE'],
    ['ink_bottle', 'בקבוק דיו', 10, 100, 100, 1, 'TRUE'],
  ];
  sheet.getRange(2, 1, rows.length + 1, rows[0].length).setValues(rows);
}

function getSheetHeaders_(sheetName) {
  return SCHEMA[sheetName];
}

function rowToObject_(sheetName, row) {
  var headers = SCHEMA[sheetName];
  var obj = {};
  headers.forEach(function (h, i) {
    obj[h] = row[i] !== undefined ? row[i] : '';
  });
  return obj;
}

function findRowByEmail_(sheet, emailCol, email) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][emailCol]).toLowerCase() === String(email).toLowerCase()) {
      return { rowIndex: i + 1, data: data[i], headers: data[0] };
    }
  }
  return null;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
