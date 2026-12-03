/* ===== 開關卡（把這一整段貼在 Code.gs 的最後面）===== */
function getOpenMap() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('關卡開關');
  if (!sh || sh.getLastRow() < 2) return 'null';
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  var map = {};
  rows.forEach(function (r) {
    if (r[0]) map[String(r[0])] = String(r[1] || '').split(',').filter(function (x) { return x; });
  });
  return JSON.stringify(map);
}

function setOpenLevels(pin, json) {
  if (String(pin) !== String(TEACHER_PIN)) throw new Error('密碼不對');
  var map = JSON.parse(json);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('關卡開關');
  if (!sh) sh = ss.insertSheet('關卡開關');
  sh.clearContents();
  var rows = [['學生', '開著的關卡', '更新時間']];
  Object.keys(map).forEach(function (name) {
    rows.push([name, (map[name] || []).join(','), new Date()]);
  });
  sh.getRange(1, 1, rows.length, 3).setValues(rows);
  return 'ok';
}
