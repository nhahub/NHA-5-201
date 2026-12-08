# Smart Clinic AI Assistant — workflow (clean copy for GitHub)

File: `smart-clinic-booking-workflow.json`

This is the presented workflow: follow-up flow, Arabic-digit routing,
always-output fix, sheet-based "My booking" with one message per
booking, plain-text menu/book rules, and the booking limit.
102 nodes, 32 Switch1 rules.

## Booking limit

Each patient can have at most 2 upcoming confirmed new bookings at a
time. Follow-up visits and editing an existing booking are exempt. A
booking whose date and time have passed frees its slot immediately.
Verified with 22 simulated cases; not live-tested yet.

## Feedback — separate trial build, not in this file

A post-visit feedback flow was built as a separate trial build
(request 1 hour after an appointment ends, 4-button rating, optional
comment, Gemini sentiment classification; verified with 79 simulated
checks, not live-tested). It is NOT part of the presented workflow
and is not included in this file.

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
5. After import, refresh the Sheets nodes so they point at the
   right tabs.
6. Save, publish, and test with your own Telegram account first.

## Do NOT upload the original file

The original workflow file still contains the real bot token. Never push it to
a public repository. Only this clean copy goes to GitHub, under
`workflows/`.
