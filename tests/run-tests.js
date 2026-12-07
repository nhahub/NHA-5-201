// Smart Clinic AI Assistant — automated workflow tests
// DEPI Round 5, Track: AI & Data Science. Team NHA-5-201.
//
// What this does
//   Static checks + live execution of the exact JavaScript from the
//   workflow's Code nodes, against the token-free v5 build:
//     final_project_followup_trial_arabic_digits_always_output_mybooking_sheet_v5_clean.json
//   No network, no Telegram, no Google account, no API key is needed.
//   Run it with:  node run-tests.js
//   Exit code 0 = every test passed. Any failure exits non-zero.
//
// What it does NOT do (still manual — see testing-and-qa-report.pdf)
//   Live Telegram tests (T3, T8, T11, T13), the reminder de-duplication
//   check (T12), Gemini availability (T10, partial), and the daily-report
//   / feedback modules (T14, T15 — separate, not in this workflow).
//   Those keep the honest statuses in the QA report; nothing here
//   upgrades them.
//
// Mapping to the test plan (SAD §9.2, tests T1–T16):
//   structure / routing / secrets  -> guards behind T2, T7, T9, T16
//   JS6 details parser             -> T4 (Arabic digits), T5 (invalid), T7 (plain message)
//   JS3 confirmation parser        -> T9 (confirm path, visit type / price)
//   JS9 My bookings               -> T16 (chat-id filtering, per-booking buttons)
//   follow-up eligibility         -> follow-up rule (7 days, one free follow-up)

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const WORKFLOW = path.join(__dirname, '..', '..',
  'final_project_followup_trial_arabic_digits_always_output_mybooking_sheet_v5_clean.json');
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-data.json'), 'utf8'));

let passed = 0, failed = 0;
const failures = [];
function check(name, ok, detail) {
  if (ok) { passed++; console.log('  PASS  ' + name); }
  else { failed++; failures.push(name); console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// ---------------------------------------------------------------- workflow file
const raw = fs.readFileSync(WORKFLOW, 'utf8');
const wf = JSON.parse(raw);
const nodes = wf.nodes;
const byName = {};
for (const n of nodes) byName[n.name] = n;
const nodeNames = new Set(nodes.map(n => n.name));

console.log('\n[1] Workflow structure');
check('workflow loads as JSON with 95 nodes', nodes.length === 95, 'got ' + nodes.length);
check('workflow is active', wf.active === true);
check('no duplicate node names', nodeNames.size === nodes.length);
check('no duplicate node ids', new Set(nodes.map(n => n.id)).size === nodes.length);
check('every Code node compiles (new Function)', nodes
  .filter(n => n.type === 'n8n-nodes-base.code')
  .every(n => { try { new Function(n.parameters.jsCode); return true; } catch (e) { return false; } }));

console.log('\n[2] Connections');
let badTargets = [];
for (const [from, outs] of Object.entries(wf.connections || {})) {
  for (const group of Object.values(outs)) for (const arr of group) for (const c of arr) {
    if (!nodeNames.has(c.node)) badTargets.push(from + ' -> ' + c.node);
  }
}
check('all connection targets exist', badTargets.length === 0, badTargets.join('; '));
check('Switch1 has 33 outputs (32 rules + fallback)', (wf.connections.Switch1.main || []).length === 33,
  'got ' + (wf.connections.Switch1.main || []).length);
check('old calendar My-booking nodes are disconnected from Switch1',
  !JSON.stringify(wf.connections.Switch1.main).includes('Get many events2'));

console.log('\n[3] Secrets — the file must be safe to upload to a public repo');
check('no Telegram bot token in the file', !/\b\d{9,}:[\w-]{35}\b/.test(raw));
check('no Google API key in the file', !/AIza[0-9A-Za-z_-]{35}/.test(raw));
check('token placeholder appears exactly 12 times',
  (raw.match(/YOUR_TELEGRAM_BOT_TOKEN/g) || []).length === 12,
  'got ' + (raw.match(/YOUR_TELEGRAM_BOT_TOKEN/g) || []).length);

// ---------------------------------------------------------------- Switch1 rules
const rules = byName.Switch1.parameters.rules.values.map(v => {
  const c = v.conditions.conditions[0] || {};
  return { left: c.leftValue || '', right: c.rightValue || '', op: (c.operator || {}).operation || '' };
});
const rights = rules.map(r => r.right);
console.log('\n[4] Switch1 routing (' + rules.length + ' rules)');
check('Switch1 has 32 rules', rules.length === 32, 'got ' + rules.length);
check('fallback is the extra output, not a rule', byName.Switch1.parameters.options.fallbackOutput === 'extra');
check('menu:book, menu:my and menu:followup rules exist',
  rights.includes('menu:book') && rights.includes('menu:my') && rights.includes('menu:followup'));
check('phone-prefix rules exist for 010/011/012/015 (Western digits)',
  ['010', '011', '012', '015'].every(p => rights.includes(p)));
check('phone-prefix rules exist for Arabic digits',
  ['٠١٠', '٠١١', '٠١٢', '٠١٥'].every(p => rights.includes(p)));
check('plain-text menu rules exist (القايمة / القائمة / menu)',
  rights.includes('القايمة') && rights.includes('القائمة') && rights.includes('menu'));
check('plain-text booking rules exist (احجز / حجز) and حجوزاتي comes before حجز',
  rights.includes('احجز') && rights.includes('حجز') && rights.includes('حجوزاتي')
  && rights.indexOf('حجوزاتي') < rights.indexOf('حجز'));
check('every menu/book rule routes to Set chat_id for start, حجوزاتي to Get my bookings',
  (() => {
    const outs = wf.connections.Switch1.main;
    const target = i => (outs[i] && outs[i][0] && outs[i][0].node) || '';
    const ok = ['القايمة', 'القائمة', 'menu', 'احجز', 'حجز'].every(w => target(rights.indexOf(w)) === 'Set chat_id for start');
    return ok && target(rights.indexOf('حجوزاتي')) === 'Get my bookings';
  })());

console.log('\n[5] Sheet mappings and Always Output Data');
check('Get row(s) in sheet1 has alwaysOutputData=true (empty-sheet silence fix)',
  byName['Get row(s) in sheet1'].alwaysOutputData === true);
check('Get my bookings has alwaysOutputData=true', byName['Get my bookings'].alwaysOutputData === true);
const appendCols = byName['Append row in sheet'].parameters.columns.value;
check('Append row writes visit-type, price and followup-for',
  ['visit-type', 'price', 'followup-for'].every(k => k in appendCols));
const upd7 = byName['Update row in sheet7'].parameters.columns.value;
check('Update row in sheet7 writes visit_type=new and followup_for empty',
  upd7.visit_type === 'new' && upd7.followup_for === '');
const fu = byName['Set follow-up state'].parameters.columns.value;
check('Set follow-up state writes visit_type=followup', fu.visit_type === 'followup');
const http5 = byName['HTTP Request5'].parameters.jsonBody || '';
check('slot-taken message (HTTP Request5) has both buttons: menu:book and menu:my',
  http5.includes('menu:book') && http5.includes('menu:my'));

// ------------------------------------------------------- run a Code node in a sandbox
function runCode(nodeName, sandbox) {
  const code = byName[nodeName].parameters.jsCode;
  const ctx = vm.createContext(Object.assign({ console }, sandbox));
  return vm.runInContext('(function(){ ' + code + ' })()', ctx);
}
function stubDollar(map) {
  return function (name) {
    const json = map[name] || {};
    return { first: () => ({ json }), all: () => [{ json }], item: { json } };
  };
}

// ---------------------------------------------------------------- JS6 — T4, T5, T7
console.log('\n[6] JS6 details parser (T4, T5, T7)');
function runJS6(text) {
  const state = [{ chat_id: '1240497834', state: 'awaiting_details', date: '2026-12-08', time: '14:40', old_id: '', visit_type: 'new', followup_for: '' }];
  return runCode('Code in JavaScript6', {
    $: stubDollar({ 'Telegram Trigger': { message: { chat: { id: 1240497834 }, text } } }),
    $input: { all: () => state.map(json => ({ json })) },
  })[0].json;
}
const western = runJS6(DATA.detailsParser.westernDigits);
check('T7 plain Western-digits message parses (valid, phone 01065634112)',
  western.valid === true && western.phone === '01065634112' && western.name === 'Ahmed Khalid Anwar' && western.age === 25,
  JSON.stringify(western));
const arabic = runJS6(DATA.detailsParser.arabicDigits);
check('T4 plain Arabic-digits message parses (phone converted to 01065634112)',
  arabic.valid === true && arabic.phone === '01065634112' && arabic.age === 25, JSON.stringify(arabic));
const badAge = runJS6(DATA.detailsParser.invalidAge);
check('T5 age 150 is invalid', badAge.valid === false);
const badName = runJS6(DATA.detailsParser.invalidTwoWordName);
check('T5 two-word name is invalid', badName.valid === false);
const noPending = runCode('Code in JavaScript6', {
  $: stubDollar({ 'Telegram Trigger': { message: { chat: { id: 1240497834 }, text: DATA.detailsParser.westernDigits } } }),
  $input: { all: () => [] },
})[0].json;
check('no pending booking returns no_pending=true instead of going silent', noPending.no_pending === true);

// ---------------------------------------------------------------- JS3 — T9
console.log('\n[7] JS3 confirmation parser (T9)');
function runJS3(text) {
  const DateTime = {
    fromISO: iso => ({ toISO: () => iso + ':00.000+02:00', plus: () => ({ toISO: () => iso + ':00.000+02:00' }) }),
  };
  return runCode('Code in JavaScript3', {
    $json: { callback_query: { message: { chat: { id: 1240497834 }, message_id: 1, text } } },
    DateTime,
  })[0].json;
}
const js3new = runJS3(DATA.confirmationText.newVisit);
check('new visit parses as visit_type=new, price 250, date 2026-12-08 14:40',
  js3new.visit_type === 'new' && js3new.price === 250 && js3new.date === '2026-12-08' && js3new.time === '14:40',
  JSON.stringify(js3new));
const js3fu = runJS3(DATA.confirmationText.followup);
check('follow-up parses as visit_type=followup, price 0, followup_for set',
  js3fu.visit_type === 'followup' && js3fu.price === 0 && js3fu.followup_for === 'v0gemqpmo34008vm69aou7onvo',
  JSON.stringify(js3fu));

// ---------------------------------------------------------------- JS9 — T16
console.log('\n[8] JS9 My bookings (T16)');
function runJS9(rows) {
  const DateTime = { now: () => ({ setZone: () => ({ toFormat: () => '2026-12-07' }) }) };
  return runCode('Code in JavaScript9', {
    $: stubDollar({ Switch1: { callback_query: { message: { chat: { id: 1240497834 } } } } }),
    $input: { all: () => rows.map(json => ({ json })) },
    DateTime,
  });
}
const my = runJS9(DATA.myBookingsRows);
check('My bookings lists 2 upcoming bookings (one message per booking)',
  my.length === 2, 'got ' + my.length);
check('cancelled 2026-12-03 booking is excluded', my.every(m => !m.json.text.includes('2026-12-03')));
check('another chat\'s booking is excluded (T16)', my.every(m => !m.json.text.includes('Another Patient')));
check('bookings are sorted earliest first (2026-12-08 before 2026-12-09)',
  my[0].json.text.includes('2026-12-08') && my[1].json.text.includes('2026-12-09'));
check('each booking has its own cancel:/edit: buttons with its own booking-id',
  my[0].json.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'cancel:v0gemqpmo34008vm69aou7onvo')
  && my[1].json.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'cancel:ldc03rtcrvia8gf78jle43oitc'));
const myEmpty = runJS9([]);
check('no upcoming bookings returns one empty message', myEmpty.length === 1 && myEmpty[0].json.text.includes('مفيش'));

// ------------------------------------------------------- follow-up eligibility
console.log('\n[9] Follow-up eligibility (7 days, one free follow-up)');
function cairoToday() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
  return now.toISOString().slice(0, 10);
}
function daysAgo(n) {
  const d = new Date(cairoToday() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
function runEligibility(rows) {
  return runCode('Check follow-up eligibility', {
    $: stubDollar({ Switch1: { callback_query: { message: { chat: { id: 1240497834 } } } } }),
    $input: { all: () => rows.map(json => ({ json })) },
  })[0].json;
}
const base = { 'chat-id': '1240497834', name: 'Ahmed Khalid Anwar', status: 'confirmed', 'visit-type': 'new', 'followup-for': '' };
check('booking 3 days ago is eligible',
  runEligibility([{ ...base, 'booking-id': 'b1', date: daysAgo(3) }]).eligible === true);
check('booking 10 days ago is expired',
  runEligibility([{ ...base, 'booking-id': 'b1', date: daysAgo(10) }]).eligible === false);
check('future booking is not eligible (visit has not happened)',
  runEligibility([{ ...base, 'booking-id': 'b1', date: daysAgo(-2) }]).eligible === false);
check('already-used follow-up blocks a second free one',
  runEligibility([
    { ...base, 'booking-id': 'b1', date: daysAgo(3) },
    { ...base, 'booking-id': 'b2', date: daysAgo(2), 'visit-type': 'followup', 'followup-for': 'b1' },
  ]).eligible === false);
check('no previous booking is not eligible',
  runEligibility([]).eligible === false);
check('cancelled-only booking is not eligible',
  runEligibility([{ ...base, 'booking-id': 'b1', date: daysAgo(3), status: 'Cancelled' }]).eligible === false);

// ---------------------------------------------------------------- summary
console.log('\n' + passed + ' passed, ' + failed + ' failed.');
if (failed) { console.log('Failed: ' + failures.join('; ')); process.exit(1); }
console.log('All automated workflow tests passed.');
