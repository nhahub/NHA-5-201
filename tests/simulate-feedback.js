// Trial feedback build — simulation + verification (no network, no Telegram, no Google)
// Run: node simulate-feedback.js
// Note: copied from the goal's hidden_files/simulate_v7.js with two
// adjustments only — file paths are relative to this tests/ folder, and
// the live bot token is read from the live trial-build file at runtime instead of
// being written in this file (see section [9]), so this suite is safe
// to publish with the submission package. Test logic is unchanged.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DIR = path.join(__dirname, '..', '..');
const V7 = path.join(DIR, 'final_project_followup_trial_arabic_digits_always_output_mybooking_sheet_v7_feedback.json');
const V7_CLEAN = path.join(DIR, 'final_project_followup_trial_arabic_digits_always_output_mybooking_sheet_v7_feedback_clean.json');
const V6 = path.join(DIR, 'smart-clinic-booking-workflow.json');

let passed = 0, failed = 0;
const failures = [];
function check(name, ok, detail) {
  if (ok) { passed++; console.log('  PASS  ' + name); }
  else { failed++; failures.push(name); console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

const wf = JSON.parse(fs.readFileSync(V7, 'utf8'));
const v6 = JSON.parse(fs.readFileSync(V6, 'utf8'));
const nodes = wf.nodes;
const byName = {};
for (const n of nodes) byName[n.name] = n;
const nodeNames = new Set(nodes.map(n => n.name));

// ---- minimal Luxon-like DateTime (Cairo = UTC+2 in December, no DST) ----
const CAIRO_OFF_MS = 2 * 3600 * 1000;
class DT {
  constructor(ms) { this.ms = ms; }
  static now() { return new DT(FIXED_NOW_MS); }
  static fromISO(iso) {
    const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return new DT(NaN);
    return new DT(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - CAIRO_OFF_MS);
  }
  setZone() { return this; }
  plus(d) { return new DT(this.ms + ((d.minutes || 0) * 60000 + (d.hours || 0) * 3600000)); }
  toFormat() {
    const d = new Date(this.ms + CAIRO_OFF_MS);
    const p = n => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
  }
  get isValid() { return !isNaN(this.ms); }
  valueOf() { return this.ms; }
}
// "now" for all simulations: 2026-12-07 18:00 Africa/Cairo
const FIXED_NOW_MS = Date.UTC(2026, 11, 7, 16, 0, 0);

function runCode(nodeName, sandbox) {
  const code = byName[nodeName].parameters.jsCode;
  const ctx = vm.createContext(Object.assign({ console, DateTime: DT }, sandbox));
  return vm.runInContext('(function(){ ' + code + ' })()', ctx);
}
function stubDollar(map) {
  return function (name) {
    const json = map[name] || {};
    return { first: () => ({ json }), all: () => [{ json }], item: { json } };
  };
}

// ================================================================ [1] structure
console.log('\n[1] Workflow structure');
check('trial feedback build has 129 nodes (102 presented-workflow nodes + 27 new)', nodes.length === 129, 'got ' + nodes.length);
check('workflow is active', wf.active === true);
check('no duplicate node names', nodeNames.size === nodes.length);
check('no duplicate node ids', new Set(nodes.map(n => n.id)).size === nodes.length);
check('every Code node compiles (new Function)', nodes
  .filter(n => n.type === 'n8n-nodes-base.code')
  .every(n => { try { new Function(n.parameters.jsCode); return true; } catch (e) { console.log('   compile fail:', n.name, e.message); return false; } }));

// v6 nodes untouched except Switch1 rules + workflow name
const v6ByName = {};
for (const n of v6.nodes) v6ByName[n.name] = n;
let untouched = true;
for (const n of v6.nodes) {
  const m = byName[n.name];
  if (!m) { untouched = false; console.log('   missing v6 node:', n.name); continue; }
  const a = JSON.parse(JSON.stringify(n));
  const b = JSON.parse(JSON.stringify(m));
  if (n.name === 'Switch1') {
    if (b.parameters.rules.values.length !== 34) { untouched = false; console.log('   Switch1 rules != 34'); }
    a.parameters.rules.values = []; b.parameters.rules.values = [];
  }
  if (JSON.stringify(a) !== JSON.stringify(b)) { untouched = false; console.log('   changed v6 node:', n.name); }
}
check('all 102 v6 nodes byte-identical except Switch1 rules', untouched);
check('Switch1 has 34 rules', byName['Switch1'].parameters.rules.values.length === 34);
const swOuts = (wf.connections.Switch1.main || []);
check('Switch1 has 35 outputs (34 rules + fallback)', swOuts.length === 35, 'got ' + swOuts.length);
check('Switch1 rule 32 (fb:) -> Parse Feedback Callback',
  JSON.stringify(swOuts[32]) === JSON.stringify([{ node: 'Parse Feedback Callback', type: 'main', index: 0 }]));
check('Switch1 rule 33 (plain text) -> Get feedback state',
  JSON.stringify(swOuts[33]) === JSON.stringify([{ node: 'Get feedback state', type: 'main', index: 0 }]));
check('Switch1 fallback (extra) re-routed -> Get feedback state',
  JSON.stringify(swOuts[34]) === JSON.stringify([{ node: 'Get feedback state', type: 'main', index: 0 }]));
check('old 32 rules still point at their v6 targets',
  eq(swOuts.slice(0, 32), (v6.connections.Switch1.main || []).slice(0, 32)));

// ================================================================ [2] connections
console.log('\n[2] Connections');
let badTargets = [];
for (const [from, outs] of Object.entries(wf.connections || {})) {
  for (const group of Object.values(outs)) for (const arr of group) for (const c of arr) {
    if (!nodeNames.has(c.node)) badTargets.push(from + ' -> ' + c.node);
    if (!nodeNames.has(from)) badTargets.push('unknown source ' + from);
  }
}
check('all connection targets exist', badTargets.length === 0, badTargets.join('; '));
const NEW_NODES = ['Get feedback state', 'Check feedback state', 'Is feedback comment?',
  'Prepare sentiment input', 'AI Agent - Feedback Sentiment', 'Google Gemini Chat Model - Feedback',
  'Parse sentiment', 'Update Feedback row', 'Set feedback state done', 'Send feedback thanks',
  'Schedule Trigger - Feedback', 'Get all bookings for feedback', 'Filter feedback due',
  'Loop feedback bookings', 'Send feedback request', 'Mark feedback sent',
  'Parse Feedback Callback', 'Route Feedback Action', 'Get booking for feedback',
  'Prepare feedback row', 'Append Feedback row', 'Set feedback state awaiting',
  'Send comment prompt', 'Update Booking Row (No-show)', 'Send no-show thanks',
  'Set feedback state done (skip)', 'Send feedback thanks (skip)'];
check('all 27 new nodes present', NEW_NODES.every(n => nodeNames.has(n)),
  NEW_NODES.filter(n => !nodeNames.has(n)).join(', '));
const hasIncoming = new Set();
for (const outs of Object.values(wf.connections || {}))
  for (const group of Object.values(outs)) for (const arr of group) for (const c of arr) hasIncoming.add(c.node);
const noIncoming = NEW_NODES.filter(n => !hasIncoming.has(n) && n !== 'Schedule Trigger - Feedback'
  && n !== 'Google Gemini Chat Model - Feedback'); // sub-node: wired via ai_languageModel, no main input
check('every new node (except the Schedule Trigger and the Gemini sub-node) has an incoming connection', noIncoming.length === 0, noIncoming.join(', '));
const hasOutgoing = new Set(Object.keys(wf.connections || {}));
const TERMINAL = ['Send feedback thanks', 'Send comment prompt', 'Send no-show thanks', 'Send feedback thanks (skip)'];
const noOutgoing = NEW_NODES.filter(n => !hasOutgoing.has(n) && !TERMINAL.includes(n));
check('every new node (except terminal send nodes) has an outgoing connection', noOutgoing.length === 0, noOutgoing.join(', '));
check('Is feedback comment? false branch -> Get row(s) in sheet2 (AI path kept)',
  JSON.stringify(wf.connections['Is feedback comment?'].main[1]) === JSON.stringify([{ node: 'Get row(s) in sheet2', type: 'main', index: 0 }]));
check('Route Feedback Action has 5 rule outputs + fallback',
  (wf.connections['Route Feedback Action'].main || []).length === 6);
check('Loop feedback bookings: done output empty, loop output -> Send feedback request',
  JSON.stringify(wf.connections['Loop feedback bookings'].main) ===
  JSON.stringify([[], [{ node: 'Send feedback request', type: 'main', index: 0 }]]));
check('Send feedback request error output loops back (no silent stall)',
  JSON.stringify(wf.connections['Send feedback request'].main[1]) === JSON.stringify([{ node: 'Loop feedback bookings', type: 'main', index: 0 }]));
check('Gemini feedback node wired as ai_languageModel to the sentiment agent',
  JSON.stringify(wf.connections['Google Gemini Chat Model - Feedback']) ===
  JSON.stringify({ ai_languageModel: [[{ node: 'AI Agent - Feedback Sentiment', type: 'ai_languageModel', index: 0 }]] }));

// ================================================================ [3] columns / patterns
console.log('\n[3] Columns, credentials, sender');
const raw = fs.readFileSync(V7, 'utf8');
for (const col of ['feedback-sent', 'appointment-id', 'patient-name', 'rating', 'feedback-text', 'sentiment', 'created-at'])
  check(`column "${col}" referenced`, raw.includes(col));
check('Feedback tab referenced by name (mode "name")',
  JSON.stringify(byName['Append Feedback row'].parameters.sheetName).includes('"mode": "name"') ||
  JSON.stringify(byName['Append Feedback row'].parameters.sheetName).includes('"mode":"name"'));
check('feedback sender trigger is every 30 min',
  byName['Schedule Trigger - Feedback'].parameters.rule.interval[0].expression === '*/30 * * * *');
check('no second Telegram Trigger (only one webhook per bot)',
  nodes.filter(n => n.type === 'n8n-nodes-base.telegramTrigger').length === 1);
check('sentiment agent reuses Gemini credential MFR2xUSHxn6Gwtbv + models/gemini-flash-latest',
  byName['Google Gemini Chat Model - Feedback'].credentials.googlePalmApi.id === 'MFR2xUSHxn6Gwtbv' &&
  byName['Google Gemini Chat Model - Feedback'].parameters.modelName === 'models/gemini-flash-latest');
check('sheet doc id unchanged', raw.includes('1Y3WNOdvuw-WXPrRiekWhW-sAGUFHeaVOtAwkBXz5D68'));
const fbReq = JSON.stringify(byName['Send feedback request'].parameters);
check('feedback request has all 4 buttons (fb:great/ok/bad/no-show)',
  ['fb:great:', 'fb:ok:', 'fb:bad:', 'fb:no-show:'].every(s => fbReq.includes(s)));
check('comment prompt has fb:skip button',
  JSON.stringify(byName['Send comment prompt'].parameters).includes('fb:skip:'));

// ================================================================ [4] Filter feedback due
console.log('\n[4] Filter feedback due (now = 2026-12-07 18:00 Cairo)');
function runDue(rows) {
  return runCode('Filter feedback due', { $input: { all: () => rows.map(json => ({ json })) } });
}
const base = { 'booking-id': 'x1', 'chat-id': '1240497834', name: 'Ahmed', status: 'confirmed', 'feedback-sent': '' };
const dueCases = [
  ['due: ended 2h ago (14:40 -> end 15:00, ask from 16:00)', { ...base, date: '2026-12-07', time: '14:40' }, true],
  ['not yet due: ended 10 min ago (17:30 -> end 17:50, ask from 18:50)', { ...base, date: '2026-12-07', time: '17:30' }, false],
  ['too old: ended 2 days ago', { ...base, date: '2026-12-05', time: '09:00' }, false],
  ['cancelled booking (due time)', { ...base, date: '2026-12-07', time: '14:40', status: 'Cancelled' }, false],
  ['already asked (feedback-sent Yes)', { ...base, date: '2026-12-07', time: '14:40', 'feedback-sent': 'Yes' }, false],
  ['already asked (feedback-sent "yes" lowercase)', { ...base, date: '2026-12-07', time: '14:40', 'feedback-sent': 'yes' }, false],
  ['future booking (tomorrow 09:00)', { ...base, date: '2026-12-08', time: '09:00' }, false],
  ['boundary: ended exactly 60 min ago (16:40 -> end 17:00, ask from 18:00)', { ...base, date: '2026-12-07', time: '16:40' }, true],
  ['boundary: ended 25h ago (16:00 yesterday -> ask window ended 17:00 today)', { ...base, date: '2026-12-06', time: '16:00' }, false],
  ['status case-insensitive ("CONFIRMED")', { ...base, date: '2026-12-07', time: '14:40', status: 'CONFIRMED' }, true],
  ['follow-up visit is also asked (no visit-type filter)', { ...base, date: '2026-12-07', time: '14:40', 'visit-type': 'followup' }, true],
];
for (const [name, row, want] of dueCases) {
  const got = runDue([row]).length === 1;
  check(name, got === want, `expected ${want ? 'due' : 'skipped'}, got ${got ? 'due' : 'skipped'}`);
}
const mixed = runDue([
  { ...base, 'booking-id': 'due1', date: '2026-12-07', time: '14:40' },
  { ...base, 'booking-id': 'skip1', date: '2026-12-07', time: '14:40', status: 'Cancelled' },
  { ...base, 'booking-id': 'due2', date: '2026-12-07', time: '10:00' },
]);
check('mixed rows: only the 2 due ones pass', mixed.length === 2 && mixed.every(m => m.json['booking-id'].startsWith('due')),
  JSON.stringify(mixed.map(m => m.json['booking-id'])));

// ================================================================ [5] Parse Feedback Callback
console.log('\n[5] Parse Feedback Callback');
function runParseCb(data) {
  return runCode('Parse Feedback Callback', {
    $input: { first: () => ({ json: { callback_query: { id: 'cb1', data, message: { chat: { id: 1240497834 }, message_id: 7 }, from: { id: 1240497834 } } } }) },
  })[0].json;
}
const cbCases = [
  ['fb:great:<id>', 'fb:great:v0gemqpmo34008vm69aou7onvo', 'great', 'v0gemqpmo34008vm69aou7onvo'],
  ['fb:ok:<id>', 'fb:ok:v0gemqpmo34008vm69aou7onvo', 'ok', 'v0gemqpmo34008vm69aou7onvo'],
  ['fb:bad:<id>', 'fb:bad:v0gemqpmo34008vm69aou7onvo', 'bad', 'v0gemqpmo34008vm69aou7onvo'],
  ['fb:no-show:<id>', 'fb:no-show:v0gemqpmo34008vm69aou7onvo', 'no-show', 'v0gemqpmo34008vm69aou7onvo'],
  ['fb:skip:<id>', 'fb:skip:v0gemqpmo34008vm69aou7onvo', 'skip', 'v0gemqpmo34008vm69aou7onvo'],
];
for (const [name, data, action, id] of cbCases) {
  const r = runParseCb(data);
  check(`${name} -> action=${action}, booking_id kept, chatId=1240497834`,
    r.action === action && r.booking_id === id && r.chatId === '1240497834', JSON.stringify(r));
}
const unk = runParseCb('menu:book');
check('unknown callback -> action=unknown, empty booking_id', unk.action === 'unknown' && unk.booking_id === '');

// ================================================================ [6] Prepare feedback row (rating -> sentiment)
console.log('\n[6] Prepare feedback row (rating -> sentiment mapping)');
function runPrepRow(action, rows) {
  return runCode('Prepare feedback row', {
    $: stubDollar({ 'Parse Feedback Callback': { action, booking_id: 'v0gemqpmo34008vm69aou7onvo', chatId: '1240497834' } }),
    $input: { all: () => rows.map(json => ({ json })) },
  })[0].json;
}
const brow = [{ 'booking-id': 'v0gemqpmo34008vm69aou7onvo', name: 'Ahmed Khalid Anwar' }];
check('great -> sentiment Positive', runPrepRow('great', brow).sentiment === 'Positive');
check('ok -> sentiment Neutral', runPrepRow('ok', brow).sentiment === 'Neutral');
check('bad -> sentiment Negative', runPrepRow('bad', brow).sentiment === 'Negative');
const prow = runPrepRow('great', brow);
check('row carries appointment-id, patient-name, rating, empty feedback-text, created-at',
  prow['appointment-id'] === 'v0gemqpmo34008vm69aou7onvo' && prow['patient-name'] === 'Ahmed Khalid Anwar' &&
  prow.rating === 'great' && prow['feedback-text'] === '' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(prow['created-at']),
  JSON.stringify(prow));
check('booking not found -> empty patient-name (no wrong name)',
  runPrepRow('great', [{ 'booking-id': 'other-id', name: 'Someone Else' }])['patient-name'] === '');

// ================================================================ [7] Check feedback state
console.log('\n[7] Check feedback state');
function runCheckState(trigJson, stateRows) {
  return runCode('Check feedback state', {
    $: stubDollar({ 'Telegram Trigger': trigJson }),
    $input: { all: () => stateRows.map(json => ({ json })) },
  })[0].json;
}
const msg = t => ({ message: { chat: { id: 1240497834 }, text: t } });
const fbRow = { chat_id: '1240497834', state: 'awaiting_feedback', old_id: 'v0gemqpmo34008vm69aou7onvo' };
let r = runCheckState(msg('الدكتور كان ممتاز'), [fbRow]);
check('awaiting_feedback + comment -> is_feedback=true, booking_id from old_id',
  r.is_feedback === true && r.booking_id === 'v0gemqpmo34008vm69aou7onvo', JSON.stringify(r));
r = runCheckState(msg('الدكتور كان ممتاز'), [{ chat_id: '1240497834', state: 'done', old_id: '' }]);
check('state done -> is_feedback=false', r.is_feedback === false);
r = runCheckState({ message: { chat: { id: 1240497834 } } }, [fbRow]);
check('awaiting_feedback but no text -> is_feedback=false', r.is_feedback === false);
r = runCheckState(msg('hello'), [{ chat_id: '999', state: 'awaiting_feedback', old_id: 'abc' }]);
check('other chat awaiting_feedback -> is_feedback=false (chat-id match required)', r.is_feedback === false);
r = runCheckState(msg('hello'), []);
check('no state rows -> is_feedback=false', r.is_feedback === false);
r = runCheckState({ callback_query: { message: { chat: { id: 1240497834 } }, data: 'menu:main' } }, [fbRow]);
check('callback update (no message.text) -> is_feedback=false', r.is_feedback === false);

// ================================================================ [8] Parse sentiment + prepare prompt
console.log('\n[8] Parse sentiment');
function runParseSentiment(rawOut, ctx) {
  return runCode('Parse sentiment', {
    $json: { output: rawOut },
    $: stubDollar({ 'Prepare sentiment input': ctx }),
  })[0].json;
}
const sctx = { chat_id: '1240497834', booking_id: 'v0gemqpmo34008vm69aou7onvo', comment: 'الدكتور ممتاز' };
check('"Positive" -> Positive', runParseSentiment('Positive', sctx).sentiment === 'Positive');
check('"The comment is Negative overall." -> Negative', runParseSentiment('The comment is Negative overall.', sctx).sentiment === 'Negative');
check('"neutral" lowercase -> Neutral', runParseSentiment('neutral', sctx).sentiment === 'Neutral');
check('garbage output -> Neutral default', runParseSentiment('مش عارف', sctx).sentiment === 'Neutral');
const ps = runParseSentiment('Positive', sctx);
check('parsed row keeps chat_id, booking_id, comment', ps.chat_id === '1240497834' && ps.booking_id === 'v0gemqpmo34008vm69aou7onvo' && ps.comment === 'الدكتور ممتاز');
const prep = runCode('Prepare sentiment input', {
  $input: { first: () => ({ json: { chat_id: '1240497834', booking_id: 'v0gemqpmo34008vm69aou7onvo', text: 'الدكتور ممتاز' } }) },
})[0].json;
check('Prepare sentiment input builds a prompt containing the comment',
  prep.prompt.includes('الدكتور ممتاز') && prep.comment === 'الدكتور ممتاز' && prep.booking_id === 'v0gemqpmo34008vm69aou7onvo');

// ================================================================ [9] clean copy
console.log('\n[9] Clean copy (GitHub-safe)');
// The live bot token is read from the live v7 file at runtime and is never
// written in this file. Every check below fails safe (fails, not passes)
// if no token is found in the live file.
const liveTokenMatch = raw.match(/bot(\d{9,}:[A-Za-z0-9_-]{35})/);
const liveToken = liveTokenMatch ? liveTokenMatch[1] : '';
const liveTokenId = liveToken ? liveToken.split(':')[0] : '';
const cleanRaw = fs.readFileSync(V7_CLEAN, 'utf8');
const clean = JSON.parse(cleanRaw);
check('clean copy parses as JSON with 129 nodes', clean.nodes.length === 129);
check('clean copy Switch1 has 34 rules', clean.nodes.find(n => n.name === 'Switch1').parameters.rules.values.length === 34);
check('clean copy connections identical to live file', eq(clean.connections, wf.connections));
check('clean copy nodes identical except HTTP URLs',
  (() => {
    const a = JSON.parse(JSON.stringify(wf.nodes));
    const b = JSON.parse(JSON.stringify(clean.nodes));
    for (const n of b) if (n.type === 'n8n-nodes-base.httpRequest')
      n.parameters.url = n.parameters.url.replace('YOUR_TELEGRAM_BOT_TOKEN', 'bot' + liveToken);
    return eq(a, b);
  })());
check('no Telegram bot token in clean file', !/\b\d{9,}:[A-Za-z0-9_-]{35}\b/.test(cleanRaw));
check('no token secret fragment in clean file', liveToken !== '' && !cleanRaw.includes(liveToken) && !cleanRaw.includes(liveTokenId));
check('no Google API key in clean file', !/AIza[0-9A-Za-z_-]{35}/.test(cleanRaw));
check('token placeholder appears exactly 12 times', (cleanRaw.match(/YOUR_TELEGRAM_BOT_TOKEN/g) || []).length === 12,
  'got ' + (cleanRaw.match(/YOUR_TELEGRAM_BOT_TOKEN/g) || []).length);
check('live file still has the token in all 12 HTTP URLs', liveToken !== '' && (raw.split('bot' + liveToken).length - 1) === 12,
  'got ' + (liveToken ? raw.split('bot' + liveToken).length - 1 : 0));

console.log(`\n${passed} passed, ${failed} failed.`);
if (failed) { console.log('FAILURES:', failures.join('; ')); process.exit(1); }
console.log('All feedback checks passed.');
