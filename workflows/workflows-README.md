# Project DEPI — workflow (clean copy for GitHub)

File: `final_project_followup_trial_arabic_digits_always_output_mybooking_sheet_v7_feedback_clean.json`

This is the latest workflow version (v7): v6 booking limit plus the
post-visit feedback flow, on top of the follow-up flow, Arabic-digit
routing, always-output fix, sheet-based "My booking" with one message per
booking, and plain-text menu/book rules. 129 nodes, 34 Switch1 rules
(v6: 102 nodes, 32 rules; v7 adds 27 nodes).

## Booking limit (v6)

Each patient can have at most 2 upcoming confirmed new bookings at a
time. Follow-up visits and editing an existing booking are exempt. A
booking whose date and time have passed frees its slot immediately.
Verified with 22 simulated cases; not live-tested yet.

## Feedback (v7)

A Schedule Trigger runs every 30 minutes and sends a feedback request
1 hour after an appointment ends, within 24 hours after that. Verified
with 79 simulated checks; not live-tested yet. See the setup steps
below for the sheet changes the feedback flow needs.

## What was cleaned

- The Telegram bot token was removed from all 12 HTTP Request node URLs and
  replaced with the placeholder `YOUR_TELEGRAM_BOT_TOKEN`.
- Nothing else changed: same nodes, same connections, same rules.
- No other secrets are in the file (credential fields hold only n8n
  credential IDs, which are useless without the n8n instance).

## How to use it

1. Import this file into n8n as a new workflow (do not overwrite the
   approved workflow).
2. Replace every `YOUR_TELEGRAM_BOT_TOKEN` with your real bot token
   (12 places, all in Telegram API URLs), or better: move the token into
   an n8n Telegram credential and switch the HTTP Request nodes to it.
3. Reconnect your own credentials: Telegram, Google Sheets, Google
   Calendar, Google Gemini.
4. The Google Sheet needs the columns `visit-type`, `price`,
   `followup-for` in the booking tab and `visit_type`, `followup_for`
   in the state tab.
5. Add a `feedback-sent` column to the booking tab.
6. Create a new tab named `Feedback` with the headers `appointment-id`,
   `patient-name`, `rating`, `feedback-text`, `sentiment`, `created-at`.
7. After import, refresh the new Sheets nodes so they point at the
   right tabs.
8. Save, publish, and test with your own Telegram account first.

## Do NOT upload the original file

The original v7 file still contains the real bot token. Never push it to
a public repository. Only this clean copy goes to GitHub, under
`workflows/`.
