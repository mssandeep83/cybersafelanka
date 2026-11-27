/**
 * CyberSafeLanka pilot data receiver (Google Apps Script).
 *
 * Two tabs are kept in the Sheet:
 *   events        one row per event, the raw log (keep it: it is your audit trail)
 *   participants  one row per participant (device ID), updated as their events arrive:
 *                 baseline and endline answers side by side, scores, lesson results and help use
 *
 * Setup / update:
 * 1. In the Sheet: Extensions > Apps Script. Replace all the code with this file. Save.
 * 2. Run the function rebuildParticipants once (select it in the toolbar, click Run)
 *    to build the participants tab from events already received.
 * 3. Deploy > Manage deployments > pencil icon > Version: New version > Deploy.
 *    Keep "Who has access: Anyone". The /exec address stays the same.
 *
 * Answer codes: knowledge and choice items 1, 2, 3... = option number, 0 = "I don't know";
 * confidence and usefulness 1-5. See survey-codebook.csv.
 */
const COLS = ["received","ts","sid","code","lang","ev","phase","item","ans","m","c","q","pick","ok","score","of","conf"];

const K = ["K1","K2","K3","K4","K5","K6","K7","K8","K9","K10","K11","K12"], CF = ["C1","C2","C3"];
const MODS = ["m1","m2","m3","m4","m5"];
const P_COLS = ["sid","code","lang","first_seen","last_seen","consent",
  "age_group","gender","base_skipped"]
  .concat(K.map(k => "base_" + k), CF.map(k => "base_" + k), ["base_score","base_conf","base_done"])
  .concat(K.map(k => "end_" + k), CF.map(k => "end_" + k), ["end_score","end_conf","end_done"])
  .concat(["useful","recommend"], MODS.map(m => m + "_best"), ["lessons_done","help_opens","call_taps","learn_taps"]);
const ITEM_COL = {A1:"age_group", A2:"gender", F1:"useful", F2:"recommend"};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const events = Array.isArray(body.events) ? body.events.slice(0, 500) : [];
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = sheet(ss, "events", COLS, [3, 4]);
    const now = new Date();
    const rows = events.map(ev => COLS.map(k => k === "received" ? now : clean(ev[k])));
    if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, COLS.length).setValues(rows);
    updateParticipants(ss, events);
    return ContentService.createTextOutput("ok");
  } catch (err) {
    return ContentService.createTextOutput("error");
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput("CyberSafeLanka endpoint is running.");
}

// Rebuild the participants tab from the whole events log (safe to run any time).
function rebuildParticipants() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ev = ss.getSheetByName("events");
  const old = ss.getSheetByName("participants");
  if (old) ss.deleteSheet(old);
  if (!ev || ev.getLastRow() < 2) { sheet(ss, "participants", P_COLS, [1, 2]); return; }
  const vals = ev.getDataRange().getValues(), head = vals.shift();
  const events = vals.map(r => { const o = {}; head.forEach((h, i) => o[h] = r[i]); return o; });
  updateParticipants(ss, events);
}

function updateParticipants(ss, events) {
  if (!events.length) return;
  const sh = sheet(ss, "participants", P_COLS, [1, 2]);
  const data = sh.getDataRange().getValues();           // includes header row
  const col = {}; P_COLS.forEach((c, i) => col[c] = i);
  const rowOf = {}; for (let r = 1; r < data.length; r++) rowOf[data[r][0]] = r;
  events.forEach(e => {
    const sid = clean(e.sid); if (!sid) return;
    let r = rowOf[sid];
    if (r === undefined) { r = data.length; data.push(P_COLS.map(() => "")); rowOf[sid] = r; data[r][col.sid] = sid; }
    const row = data[r], set = (c, v) => { row[col[c]] = v; }, get = c => row[col[c]];
    const ts = clean(e.ts);
    if (e.code) set("code", clean(e.code));
    if (e.lang) set("lang", clean(e.lang));
    if (!get("first_seen") || ts < clean(get("first_seen"))) set("first_seen", ts);
    if (!get("last_seen") || ts > clean(get("last_seen"))) set("last_seen", ts);
    const num = v => (v === "" || v === undefined || v === null) ? "" : Number(v);
    switch (e.ev) {
      case "consent": set("consent", ts); break;
      case "survey_skip": set("base_skipped", "yes"); break;
      case "survey": {
        const c = ITEM_COL[e.item] || (e.phase + "_" + e.item);
        if (col[c] !== undefined) set(c, num(e.ans));
        break; }
      case "survey_done":
        if (e.phase === "base" || e.phase === "end") {
          set(e.phase + "_score", num(e.score)); set(e.phase + "_conf", num(e.conf)); set(e.phase + "_done", ts); }
        break;
      case "quiz_done": {
        const c = e.m + "_best";
        if (col[c] !== undefined) set(c, Math.max(Number(get(c)) || 0, num(e.score) || 0));
        break; }
      case "help_open": set("help_opens", (Number(get("help_opens")) || 0) + 1); break;
      case "call_tap": set("call_taps", (Number(get("call_taps")) || 0) + 1); break;
      case "learn_tap": set("learn_taps", (Number(get("learn_taps")) || 0) + 1); break;
    }
    set("lessons_done", MODS.filter(m => get(m + "_best") !== "").length);
  });
  sh.getRange(1, 1, data.length, P_COLS.length).setValues(data);
}

// textCols: 1-based columns kept as plain text (device IDs and codes keep leading zeros).
function sheet(ss, name, cols, textCols) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name); sh.appendRow(cols); sh.setFrozenRows(1); sh.setFrozenColumns(2);
    (textCols || []).forEach(c => sh.getRange(1, c, sh.getMaxRows(), 1).setNumberFormat("@"));
  }
  return sh;
}

// Keep values short and stop spreadsheet formulas being injected.
function clean(v) {
  if (v === undefined || v === null) return "";
  if (v instanceof Date) return v.toISOString();
  let s = String(v).slice(0, 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
