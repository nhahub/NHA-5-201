# Smart Clinic AI Assistant

**DEPI — Digital Egypt Pioneers Initiative | Track: AI & Data Science**

An n8n-based automation system for a single-doctor clinic. Patients talk to a Telegram bot to ask about the clinic and book appointments, an AI agent answers free-text questions, and scheduled workflows handle reminders. A daily financial report is a separate, planned module and is not part of the main workflow in this submission. Post-visit feedback is now part of the main workflow (v7).

**Try the bot:** https://t.me/DrClinicDemo_bot *(works only while the n8n workflow is active)*

---

## Features

| Module | What it does | Status |
|---|---|---|
| 1. Inquiries & booking | Button-driven Telegram menu for inquiries (address, fees, working hours) and booking against real Google Calendar availability. An AI agent answers free-text questions (clinic information only) | Working |
| 2. Reminders | Sends an interactive reminder 24 hours before each appointment: Confirm / Reschedule / Cancel | Working in the main workflow |
| 3. Daily financial report | Computes daily revenue and case count in code (not by the LLM) and emails the doctor via Gmail | Separate / planned — NOT in the main workflow |
| 4. Patient feedback | Requests feedback after the visit; an LLM classifies it as Positive, Neutral, or Negative | Working (in main workflow, v7) |
| 5. Booking limit | Limits each patient to at most 2 upcoming confirmed new bookings; follow-up visits and editing an existing booking are exempt | Working (in main workflow, v6) |

**Design principle:** decisions that must be exact (availability, bookings, money) are made in code. The LLM only understands and produces language: it answers free-text questions with clinic information, and classifies feedback sentiment. It never books an appointment and never calculates a number.

## How booking works

1. The patient taps **Book** and the bot offers the next working days (Friday and Saturday are skipped).
2. After the patient picks a day, the workflow reads that day's events from Google Calendar.
3. Code generates 20-minute slots between 09:00 and 15:00 (Africa/Cairo time), removes past slots and slots that overlap existing events, and shows the rest as buttons.
4. When the patient picks a slot, the workflow **remembers it for that chat** and asks for name, age, and phone number. The patient can send them as a normal message or as a reply. The remembered slot expires after 30 minutes and is cleared by `/start` or any menu button.
5. The bot validates the data: name of at least three words, age from 1 to 110, and an Egyptian mobile number. Both Western digits (010...) and Arabic-Indic digits (٠١٠...) are accepted.
6. The bot shows a summary to confirm.
7. On confirmation, the slot is checked **again** against the calendar. If it is still free, an event is created; otherwise the patient is told the slot was just taken. This second check prevents double booking.

## Free follow-up

The menu has a **free follow-up** button. A follow-up is free (price 0, compared with 250 EGP for a new consultation).

A patient is eligible for a free follow-up when all of the following are true:

- Their latest non-cancelled, non-follow-up booking is in the past.
- That booking was within the last 7 days.
- No free follow-up has already been used for that booking.

Only one free follow-up is allowed per original booking. The follow-up is recorded in the booking sheet with its visit type, price, and the booking it follows up on.

> **Note:** the 7-day rule is tentative and is still pending confirmation from the doctor.

## My bookings

The **My bookings** menu option reads the booking sheet (not the calendar) and shows the patient's upcoming bookings. Each booking is sent as its own message, with its date, time, visit type, and price, and each message has its own **Cancel** and **Edit** buttons for that booking. Cancelled bookings are not shown.

## Booking limit

Each patient can have at most **2 upcoming confirmed new bookings** at a time. The limit is checked when the patient taps **Book** and again at confirmation. A booking whose date and time have passed no longer counts, so its slot is freed immediately. Follow-up visits and editing an existing booking are exempt from the limit. If the sheet cannot be read, the booking is allowed (fails open). When the limit is reached, the bot shows the patient's 2 bookings with **My bookings** and main menu buttons.

> **Note:** the limit was verified with 22 simulated cases; it has not been live-tested yet.

## Patient feedback

A Schedule Trigger runs every 30 minutes and sends a feedback request 1 hour after an appointment ends (appointment time + 20 minutes), and within 24 hours after that. It only applies to confirmed bookings that have not had feedback requested yet. The request has 4 buttons: great, ok, bad, and did not attend.

Tapping a rating saves a row in the **Feedback** tab (appointment-id, patient-name, rating, feedback-text empty, sentiment from the rating: great → Positive, ok → Neutral, bad → Negative, created-at), then asks for an optional comment with a **Skip** button. A comment is classified by Gemini (`models/gemini-flash-latest`) as Positive, Neutral, or Negative and updates the row. **Skip** ends the flow with a thank-you message. **Did not attend** marks the booking row `attendance-confirmed` as No-show and `feedback-sent` as Yes, and does not create a Feedback row.

> **Note:** feedback was verified with 79 simulated checks; it has not been live-tested yet.

## Free-text questions (AI agent)

Messages that are not a button press, not a command, and not part of an active booking step go to an AI agent. It answers from clinic information only, has no booking tools, gives no medical advice, and points the patient to `/start` to book. If the AI service is unavailable, the bot falls back to the menu.

Plain-text messages also work for the menu: typing words such as "القايمة", "القائمة", "menu", "حجوزاتي", "احجز", or "حجز" opens the menu, the bookings list, or the booking flow without needing a button.

## Tech stack

- **n8n** — workflow automation engine (including the AI Agent node)
- **Telegram Bot API** — patient interface
- **Google Calendar API** — availability and appointments
- **Google Sheets API** — data store for bookings, ledger, and feedback
- **Gmail API** — daily report delivery
- **LLM API** — AI agent for free-text answers, and feedback sentiment classification

## System requirements

- An n8n instance (n8n Cloud, or self-hosted) reachable over a **public HTTPS URL**. The Telegram Trigger cannot receive messages from a plain `localhost`.
- A Telegram account, to create a bot with `@BotFather`.
- A Google account with Google Calendar (and later Sheets and Gmail).
- An API key (or a reachable model) for the LLM used by the AI agent and the feedback module.

## Installation and setup

1. **Import the workflow.** In n8n, open Workflows, choose **Import from file**, and select the workflow JSON from the `workflows/` folder:
   - `final_project_followup_trial_arabic_digits_always_output_mybooking_sheet_v7_feedback_clean.json`
   - Current workflow (v7): 129 nodes, 34 Switch1 rules (v6 booking limit + v7 feedback).
2. **Create your Telegram bot.** In Telegram, message `@BotFather`, send `/newbot`, and copy the token it gives you.
3. **Replace the token placeholder.** The copy of the workflow in this repository contains **no bot token**. Every Telegram API URL in it uses the placeholder `YOUR_TELEGRAM_BOT_TOKEN` (12 places, all in HTTP Request nodes). After import, replace the placeholder with your real bot token in n8n only — or, better, move the token into an n8n Telegram credential and switch the HTTP Request nodes to use it.
4. **Reconnect your own credentials.** Reconnect your own Telegram, Google Sheets, Google Calendar, and Google Gemini credentials in n8n after import. The credential references in the file belong to the original n8n instance and will not work on yours.
5. **Add the Google Calendar credential.** Create a **Google Calendar OAuth2 API** credential. On n8n Cloud use *Sign in with Google*. When self-hosting, create an OAuth client in Google Cloud Console, enable the Calendar API, add yourself as a test user, and use n8n's Redirect URL.
6. **Create the calendar.** In Google Calendar, create a new calendar named `Clinic Bookings`, then select it in the three calendar nodes: `Get many events`, `Get many events1`, and `Create an event1`.
7. **Prepare the Google Sheet.** The booking sheet needs the columns `visit-type`, `price`, `followup-for`, and `feedback-sent` in the booking tab, and `visit_type` and `followup_for` in the `Clinic Bookings Data` tab. The follow-up flow and the My bookings list depend on these columns. Create a new tab named `Feedback` with the headers `appointment-id`, `patient-name`, `rating`, `feedback-text`, `sentiment`, `created-at`. After import, refresh the new Sheets nodes so they point at the right tabs.
8. **Set up the AI agent.** Add a credential for your chat model, connect it to the AI Agent node, and set the memory session ID to the patient's `chat_id`. Paste the clinic information (address, fees, working hours) and the restrictions (clinic information only, no booking, no medical advice) into the agent's system prompt.
9. **Activate the workflow** with the Publish button. Conversation state is only saved while the workflow is active, so test with the published workflow, not with *Execute workflow*.

## Configuration

These values are set inside the workflow's code nodes:

| Setting | Value |
|---|---|
| Working hours | 09:00 to 15:00 |
| Appointment length | 20 minutes |
| Days off | Friday and Saturday |
| Time zone | Africa/Cairo |
| Pending booking step expires after | 30 minutes |
| Consultation price (new visit) | 250 EGP |
| Follow-up price | 0 EGP (free) |
| Clinic phone | 01014649560 |

## Usage

Open the bot in Telegram and send `/start`. Choose **Book** to see available days and times, or **Inquiry** for the clinic's address, fees, and hours. You can also type a question and the AI agent will answer it. Use **My bookings** to see your upcoming appointments, and the free follow-up button when you need a follow-up visit.

## Security

Never commit a bot token, API key, or Google credential to this repository. Keep them in n8n credentials only. If a token is ever exposed, revoke it immediately with `@BotFather` (`/revoke`) and generate a new one.

The workflow file in this repository is token-free: the bot token was removed from all Telegram API URLs and replaced with the placeholder `YOUR_TELEGRAM_BOT_TOKEN`. Never upload the original workflow file that contains the real token to a public repository.

## Project documentation

All planning and design documents are in this repository:

- Proposal
- System Analysis & Design
- Requirements Gathering — new in this submission
- Project Plan — new in this submission
- Task Assignment & Roles — new in this submission
- Lecturer Review
- Testing & QA Report — new in this submission
- Automated tests (`tests/`) — new in this submission: `node run-tests.js`, 44 passed, 0 failed
- User Manual — new in this submission
- Technical Documentation — new in this submission
- Presentation — new in this submission
- Infographic — new in this submission
- Project Info Forms (weekly deliverables)

## Timeline

| Milestone | Due |
|---|---|
| Planning & Management, Requirements Gathering | 16 Oct 2026 |
| System Analysis & Design | 6 Nov 2026 |
| Implementation | 30 Nov 2026 |
| Final Presentation, Testing & Reports | 4 Dec 2026 |

The final discussion takes place in week 21.

## Team

| Member | Role |
|---|---|
| Ahmed Khaled Abdelfattah | Team Leader — planning, architecture, documentation |
| Ahmed Hossam Abdullah | n8n automation and integrations |
| Mohamed Alaa Ibrahim | Telegram bot logic and workflow build |
| Ziad Ahmed Fathy | Testing and QA |
| Ahmed Mossa Anwar | Documentation and presentation support |
