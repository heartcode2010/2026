# HEARTCODE 2026 — The Knowledge & Human Advancement Experience

Official conference website, protected participant Zoom portal, reminder engine, and organizer dashboard for **HEARTCODE 2026** (*Two Days. Nine Pillars. One Mission: Empowering a Generation.*), hosted online by **Ambassador Heartcode** on **29–30 December 2026 (8:00 PM – 11:00 PM WAT, Africa/Lagos)**.

## What's Included

- **Approved Visual Identity Preserved**: Pure white canvas, deep navy typography (`#0A1448`), royal blue (`#0052E5`), and pink (`#E6007E`) accents, exact uploaded flyers, and unaltered lossless crop of Ambassador Heartcode's original portrait.
- **Protected Official Zoom Integration**:
  - **Day 1** (`29 Dec 2026`, `8:00 PM – 11:00 PM WAT`) and **Day 2** (`30 Dec 2026`, `8:00 PM – 11:00 PM WAT`) official Zoom URLs, Meeting IDs, and passcodes are **never embedded in the public homepage bundle**.
  - Served strictly from `/api/portal/meetings` after server-side verification of the participant's 256-bit capability token against Firestore `/portal_tokens/{sha256(token)}` and global portal availability (`/event_config/public_status`).
- **Auto-Switching Live Countdown (`Africa/Lagos`)**:
  - Counts down to Day 1 → shows Day 1 live → automatically switches to Day 2 countdown after Day 1 ends → shows Day 2 live → concluded.
- **Automated Reminder Architecture**:
  - On registration, atomically creates 9 scheduled notification records per participant (`immediate`, `48h`, `24h`, `1h`, and `15m` before both Day 1 and Day 2).
  - Respects separate **Email** and **WhatsApp** consent checkboxes.
  - Real integrations for **Resend API** (Email) and **Meta WhatsApp Business Cloud API** (approved template messages) with zero simulated delivery success.
- **Organizer Admin Dashboard** (Footer → **Organizer Access**, verified Google Sign-In):
  - **Participants**: Search, filter by pillar, view consent flags, toggle individual portal access (`Enabled` / `Disabled`), and export CSV.
  - **Zoom Meetings**: View and edit both official meeting URLs/IDs/passcodes, toggle global **Portal Access Enabled/Disabled** persisted to Firestore.
  - **Reminders**: Monitor scheduled/sent/failed/not_configured/skipped delivery status, check provider readiness, and manually resend Email or WhatsApp reminders.

## Required External Credentials for Live Notifications

Public registration, protected Zoom portal access, and the Admin Dashboard work right out of the box. To actually deliver external **email** and **WhatsApp** messages, configure these **server-side** environment variables (in AI Studio **Settings → Secrets** or **Vercel Project Settings → Environment Variables**):

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key for sending branded HTML + text emails |
| `EMAIL_FROM` | Verified sender address (e.g. `HEARTCODE 2026 <hello@yourdomain.com>`) |
| `WHATSAPP_CLOUD_TOKEN` | Meta WhatsApp Business Cloud API permanent system user token |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta WhatsApp Business Phone Number ID |
| `WHATSAPP_TEMPLATE_WELCOME` | Approved Meta template name for confirmation (`3` body params: name, schedule, link) |
| `WHATSAPP_TEMPLATE_REMINDER` | Approved Meta template name for reminders (`4` body params: name, day, time, join URL) |
| `WHATSAPP_TEMPLATE_LANG` | Template language code (defaults to `en_US`) |
| `CRON_SECRET` | Random secret securing `GET /api/cron/reminders` |

Optional server-side overrides for the official Zoom meetings (defaults match the supplied HEARTCODE 2026 meetings):
- `ZOOM_DAY1_TITLE`, `ZOOM_DAY1_DATE_LABEL`, `ZOOM_DAY1_TIME_LABEL`, `ZOOM_DAY1_MEETING_ID`, `ZOOM_DAY1_PASSCODE`, `ZOOM_DAY1_JOIN_URL`
- `ZOOM_DAY2_TITLE`, `ZOOM_DAY2_DATE_LABEL`, `ZOOM_DAY2_TIME_LABEL`, `ZOOM_DAY2_MEETING_ID`, `ZOOM_DAY2_PASSCODE`, `ZOOM_DAY2_JOIN_URL`
- `PORTAL_ACCESS_ENABLED` (`true` / `false`)

> **Important Note on Automated Background Cron Jobs**: `GET /api/cron/reminders` is implemented and protected by `CRON_SECRET`, ready to hook into Vercel Cron (or an external scheduler like cron-job.org). On Vercel Hobby tier, cron runs once daily; for `1h` and `15m` reminders, use Vercel Pro or an external scheduler calling `/api/cron/reminders` every 15 minutes with `Authorization: Bearer <CRON_SECRET>`. Reading scheduled reminders from Firestore inside an unattended cron job also requires upgrading the Firebase project to attach a service account (`roles/datastore.user`) or triggering resends manually from the authenticated Admin Dashboard.

## Deploying to Vercel

1. Push this project to GitHub.
2. Import into Vercel (auto-detects Vite + `api/[...route].ts` serverless functions + `vercel.json` routing).
3. Add any optional `RESEND_*`, `WHATSAPP_*`, and `CRON_SECRET` variables under **Project Settings → Environment Variables**.
4. Deploy.
5. Add your Vercel domain (`*.vercel.app` or custom domain) to **Firebase Console → Authentication → Settings → Authorized domains** for Organizer Google Sign-In.

## Editing Event Content

Update programme placeholders, Ambassador Heartcode's biography, contact email, and social URLs anytime in **`src/data/eventContent.ts`**.
