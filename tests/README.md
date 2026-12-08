# Automated tests — Smart Clinic AI Assistant

Automated tests for the token-free workflow builds:

- `final_project_followup_trial_arabic_digits_always_output_mybooking_sheet_v5_clean.json`
  (95 nodes, Switch1 32 rules) — tested by `run-tests.js`
- the trial feedback build (129 nodes, Switch1 34 rules) — tested by `simulate-feedback.js`

## Run

```bash
node run-tests.js
node simulate-feedback.js
```

No dependencies, no network, no Telegram account, no Google account
and no API key are needed. Exit code 0 means every test passed;
any failure exits non-zero.

## What is tested

| File | Covers |
|---|---|
| `run-tests.js` | Workflow structure (95 nodes, unique names/ids, all Code nodes compile), all connection targets exist, Switch1 32 rules and their targets, sheet mappings (visit-type / price / followup-for), Always Output Data, the two-button slot-taken message, and the secret scan (no bot token, no Google API key; placeholder exactly 12 times) |
| `run-tests.js` §6 | JS6 details parser, run as-is from the workflow: plain Western-digits message, plain Arabic-digits message, invalid age, invalid two-word name, no pending booking |
| `run-tests.js` §7 | JS3 confirmation parser: new visit (price 250) and follow-up (price 0, followup-for set) |
| `run-tests.js` §8 | JS9 My bookings, run as-is from the workflow: two upcoming bookings as two messages, cancelled and other-chat rows excluded, sorted earliest first, per-booking cancel/edit buttons |
| `run-tests.js` §9 | Follow-up eligibility, run as-is from the workflow: eligible within 7 days, expired after 7 days, future booking not eligible, already-used follow-up blocked, no previous booking, cancelled-only booking |
| `test-data.json` | Sample sheet rows and messages used by the tests. The chat id and phone are the team leader's own test identifiers, already published in the Testing & QA Report. No real patient data. |
| `simulate-feedback.js` | Trial feedback build structure (129 nodes, 27 new nodes on top of the 102-node presented workflow, all connections valid, Switch1 34 rules / 35 outputs), columns and credentials (feedback-sent, Feedback tab, 30-minute Schedule Trigger, one Telegram Trigger only, Gemini credential and model reused), and the clean copy (129 nodes, connections identical, placeholder exactly 12 times, no token, no Google API key) |
| `simulate-feedback.js` §4 | Filter feedback due, run as-is from the workflow with now fixed at 2026-12-07 18:00 Cairo: due 2 hours after the appointment ends, not yet due, too old (25 hours), cancelled, already asked (Yes / yes), future booking, both 60-minute and 24-hour boundaries, case-insensitive status, follow-up visits also asked, mixed rows |
| `simulate-feedback.js` §5 | Parse Feedback Callback: all five `fb:` actions (great / ok / bad / no-show / skip) keep the booking id and chat id; unknown callback gives action `unknown` |
| `simulate-feedback.js` §6 | Prepare feedback row: rating to sentiment mapping (great → Positive, ok → Neutral, bad → Negative), row carries appointment-id, patient-name, rating, empty feedback-text and created-at; unknown booking gives an empty patient name |
| `simulate-feedback.js` §7 | Check feedback state: comment only counts while the state is `awaiting_feedback` for the same chat id; state `done`, missing text, other chat, no state rows, and callback updates all give `is_feedback=false` |
| `simulate-feedback.js` §8 | Parse sentiment: Positive / Negative / lowercase neutral / garbage output (defaults to Neutral), parsed row keeps chat id, booking id and comment; Prepare sentiment input builds a prompt containing the comment |

### How `simulate-feedback.js` handles the bot token

The live trial-build workflow file keeps the Telegram bot token in its 12 HTTP
Request URLs (the team's choice for the live build). `simulate-feedback.js`
never writes that token in its own code: it reads the token from the
live trial-build file at runtime and uses it only to compare the live file
against the clean copy and to confirm the live file still has it in
all 12 URLs. Every one of those checks fails (not passes) if no token
is found. The file itself contains no token and no Google API key, so
it is safe to publish with this package. The original simulation
script lives in the goal's `hidden_files/simulate_v7.js`; this copy
only adjusts the file paths to this folder and the token handling
described here. Test logic is unchanged.

## Results

Run on 7 December 2026:

- `node run-tests.js` — **44 passed, 0 failed.**
- `node simulate-feedback.js` — **79 passed, 0 failed.**

Full output of both runs is in `last-run.txt`.

## What is still manual

Live Telegram tests, the reminder de-duplication check, Gemini
availability, and the daily-report module are not covered here — they
need a live bot, a live calendar/sheet, or a module that is not in
either workflow. The feedback module is covered by simulation in
`simulate-feedback.js`, but its live Telegram test (a real feedback request
arriving one hour after a real appointment, and a real rating tap)
still needs a live bot. They keep the honest statuses in
`testing-and-qa-report.pdf` (T3, T8, T10 partial, T11, T12, T13, T14,
T15). Nothing in this folder upgrades those statuses.

## Re-running after a workflow change

1. Export the new workflow from n8n, strip the token the same way
   (replace it with `YOUR_TELEGRAM_BOT_TOKEN` in all 12 places),
   and save it as the `*_clean.json` file next to this folder.
2. Run `node run-tests.js` and `node simulate-feedback.js` again.
3. If a test fails, fix the workflow — do not weaken the test to
   make it pass — and note the change in the Testing & QA Report.
