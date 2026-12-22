/**
 * Sổ tay công việc: nối app với Google Sheet này.
 * Dán toàn bộ đoạn này vào Tiện ích mở rộng > Apps Script, rồi Triển khai > Ứng dụng web.
 * KEY là mã bí mật do app tạo. Không gửi mã này hoặc đường link /exec cho người khác.
 */
const KEY = '__KEY__';

function doGet() {
  return out_({ ok: true, app: 'so-tay-cong-viec' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents);
    if (KEY.length < 16 || req.key !== KEY) return out_({ ok: false, code: 'key' });
    lock.waitLock(20000);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const run = { info: info_, init: init_, read: read_, write: write_, lists: lists_ }[req.op];
    if (!run) return out_({ ok: false, code: 'op' });
    return out_({ ok: true, data: run(ss, req) });
  } catch (err) {
    return out_({ ok: false, code: err.code || 'error', message: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function tab_(ss, name) {
  const s = ss.getSheetByName(name);
  if (!s) { const e = new Error('Không có tab ' + name); e.code = 'tab'; throw e; }
  return s;
}

function info_(ss) {
  return { url: ss.getUrl(), name: ss.getName(), tabs: ss.getSheets().map(s => s.getName()) };
}

/** Tạo dòng tiêu đề và danh sách chọn. Chỉ chạy khi tab đang trống. */
function init_(ss, req) {
  const s = tab_(ss, req.tab);
  if (s.getLastRow() > 0) return { made: false };
  s.getRange(1, 1, 1, req.head.length).setValues([req.head]).setFontWeight('bold');
  s.setFrozenRows(1);
  Object.keys(req.lists).forEach(c => {
    const rule = SpreadsheetApp.newDataValidation().requireValueInList(req.lists[c], true).setAllowInvalid(true).build();
    s.getRange(2, Number(c) + 1, s.getMaxRows() - 1, 1).setDataValidation(rule);
  });
  return { made: true };
}

function read_(ss, req) {
  const s = tab_(ss, req.tab);
  const r1 = req.r1, r2 = Math.min(req.r2, s.getLastRow()), c2 = Math.min(req.c2, s.getLastColumn());
  if (r2 < r1 || c2 < 1) return [];
  return s.getRange(r1, 1, r2 - r1 + 1, c2).getDisplayValues();
}

/** Mỗi ô: null = bỏ qua, {t:'text'|'date'|'pct'|'num', v}. Chữ luôn được ghi là chữ, không chạy thành công thức. */
function write_(ss, req) {
  const s = tab_(ss, req.tab);
  if (req.row > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), req.row - s.getMaxRows());
  if (req.cells.length > s.getMaxColumns()) s.insertColumnsAfter(s.getMaxColumns(), req.cells.length - s.getMaxColumns());
  req.cells.forEach((c, i) => {
    if (!c) return;
    const r = s.getRange(req.row, i + 1);
    if (c.t === 'date') r.setValue(Utilities.parseDate(c.v, ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy')).setNumberFormat('dd/mm/yyyy');
    else if (c.t === 'pct') r.setValue(c.v).setNumberFormat('0%');
    else if (c.t === 'num') r.setValue(c.v);
    else if (c.v !== '') r.setRichTextValue(SpreadsheetApp.newRichTextValue().setText(String(c.v)).build());
  });
  SpreadsheetApp.flush();
  return true;
}

/** Danh sách chọn (dropdown) của từng cột, đọc ở dòng ngay dưới tiêu đề. */
function lists_(ss, req) {
  const s = tab_(ss, req.tab), row = req.row, n = Math.min(26, s.getLastColumn());
  if (row > s.getMaxRows() || n < 1) return {};
  const T = SpreadsheetApp.DataValidationCriteria, o = {};
  s.getRange(row, 1, 1, n).getDataValidations()[0].forEach((d, i) => {
    if (!d) return;
    const t = d.getCriteriaType(), a = d.getCriteriaValues();
    if (t === T.VALUE_IN_LIST) o[i] = a[0].map(String);
    if (t === T.VALUE_IN_RANGE) o[i] = a[0].getDisplayValues().flat().filter(String);
  });
  return o;
}
