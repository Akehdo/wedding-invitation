/**
 * Приём ответов анкеты в Google Таблицу.
 * Как подключить — см. README.md (раздел «Анкета»).
 */
// ID таблицы «Свадьба — ответы гостей» (из её адреса). Если скрипт создан
// прямо из таблицы (Расширения → Apps Script), можно оставить пустым.
var SHEET_ID = "16QHqdKF50IKBCgRuiUsPbnnMWQvzIZBPP9yS3EhMEis";
var SHEET_NAME = "Ответы";

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Дата и время", "Имя и фамилия", "Ответ"]);
      sheet.setFrozenRows(1);
    }

    var p = (e && e.parameter) || {};
    var name = safe(String(p.name || "").slice(0, 200));
    var answer = p.attendance === "yes" ? "С радостью буду!" : "К сожалению, не смогу";

    sheet.appendRow([new Date(), name, answer]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

// Открыв URL веб-приложения в браузере, можно проверить, что оно работает.
function doGet() {
  return ContentService.createTextOutput("Анкета подключена ✓");
}

// Защита от формул: значение, начинающееся с = + - @, таблица посчитала бы формулой.
function safe(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
