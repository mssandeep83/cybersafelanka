/**
 * CyberSafeLanka pilot data receiver (Google Apps Script).
 *
 * Setup (about 5 minutes):
 * 1. Create a Google Sheet, e.g. "CyberSafeLanka pilot data", in a Google account your project controls.
 * 2. In the Sheet: Extensions > Apps Script. Delete the sample code and paste this whole file. Save.
 * 3. Deploy > New deployment > type "Web app".
 *    Execute as: Me.  Who has access: Anyone.  Click Deploy and authorise.
 * 4. Copy the Web app URL (ends in /exec) and paste it as `endpoint` in the CONFIG block of index.html
 *    (or send it to Claude to do it).
 *
 * Each phone sends batches of anonymous events. Each event becomes one row in the "events" tab.
 * No names or phone numbers are collected by the app.
 */
const COLS = ["received","ts","sid","code","lang","ev","phase","item","ans","m","c","q","pick","ok","score","of","conf"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const events = Array.isArray(body.events) ? body.events.slice(0, 500) : [];
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName("events");
    if (!sh) { sh = ss.insertSheet("events"); sh.appendRow(COLS); sh.setFrozenRows(1); }
    const now = new Date();
    const rows = events.map(ev => COLS.map(k => k === "received" ? now : clean(ev[k])));
    if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, COLS.length).setValues(rows);
    return ContentService.createTextOutput("ok");
  } catch (err) {
    return ContentService.createTextOutput("error");
  } finally {
    lock.releaseLock();
  }
}

// Keep values short and stop spreadsheet formulas being injected.
function clean(v) {
  if (v === undefined || v === null) return "";
  let s = String(v).slice(0, 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function doGet() {
  return ContentService.createTextOutput("CyberSafeLanka endpoint is running.");
}
