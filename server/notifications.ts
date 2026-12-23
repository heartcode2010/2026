import type { MeetingDetails, MeetingsConfig } from './meetingStore.ts';

export type DeliveryStatus = 'sent' | 'failed' | 'not_configured' | 'skipped_no_consent';

export type NotificationTrigger =
  | 'immediate'
  | 'day1_48h'
  | 'day1_24h'
  | 'day1_1h'
  | 'day1_15m'
  | 'day2_48h'
  | 'day2_24h'
  | 'day2_1h'
  | 'day2_15m';

export interface NotificationTarget {
  fullName: string;
  email: string;
  whatsapp: string;
  emailConsent: boolean;
  whatsappConsent: boolean;
  trigger: NotificationTrigger;
  portalUrl?: string;
}

export interface ChannelResult {
  status: DeliveryStatus;
  error: string;
  providerMessageId?: string;
}

export interface ProviderReadiness {
  emailConfigured: boolean;
  whatsappConfigured: boolean;
  cronSecretConfigured: boolean;
  emailProvider: string;
  whatsappProvider: string;
}

export function getProviderReadiness(): ProviderReadiness {
  const emailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );
  return {
    emailConfigured,
    whatsappConfigured,
    cronSecretConfigured: Boolean(process.env.CRON_SECRET),
    emailProvider: 'Resend API',
    whatsappProvider: 'Meta WhatsApp Business Cloud API',
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function describeTrigger(trigger: NotificationTrigger): { subject: string; lead: string; day: 'both' | 'day1' | 'day2' } {
  switch (trigger) {
    case 'immediate':
      return {
        subject: 'HEARTCODE 2026 — Registration Confirmed & Zoom Access',
        lead: 'Your seat for HEARTCODE 2026 is confirmed. Save your personal Event Access Portal link and official Zoom meeting details below.',
        day: 'both',
      };
    case 'day1_48h':
      return {
        subject: '48 Hours to Go — HEARTCODE 2026 Day 1',
        lead: 'HEARTCODE 2026 Day 1 begins in 48 hours (Tuesday, 29 December 2026 at 8:00 PM WAT).',
        day: 'day1',
      };
    case 'day1_24h':
      return {
        subject: 'Tomorrow Evening — HEARTCODE 2026 Day 1',
        lead: 'Reminder: Day 1 starts tomorrow at 8:00 PM WAT (Africa/Lagos).',
        day: 'day1',
      };
    case 'day1_1h':
      return {
        subject: 'Starting in 1 Hour — HEARTCODE 2026 Day 1',
        lead: 'We go live in 1 hour at 8:00 PM WAT. Here is your direct Day 1 Zoom link.',
        day: 'day1',
      };
    case 'day1_15m':
      return {
        subject: 'Starting in 15 Minutes — Join HEARTCODE 2026 Day 1',
        lead: 'The Zoom room is opening now for Day 1. Click below to join.',
        day: 'day1',
      };
    case 'day2_48h':
      return {
        subject: '48 Hours to Go — HEARTCODE 2026 Day 2',
        lead: 'HEARTCODE 2026 Day 2 begins in 48 hours (Wednesday, 30 December 2026 at 8:00 PM WAT).',
        day: 'day2',
      };
    case 'day2_24h':
      return {
        subject: 'Tomorrow Evening — HEARTCODE 2026 Day 2',
        lead: 'Reminder: Day 2 starts tomorrow at 8:00 PM WAT (Africa/Lagos).',
        day: 'day2',
      };
    case 'day2_1h':
      return {
        subject: 'Starting in 1 Hour — HEARTCODE 2026 Day 2',
        lead: 'Day 2 goes live in 1 hour at 8:00 PM WAT. Here is your direct Day 2 Zoom link.',
        day: 'day2',
      };
    case 'day2_15m':
      return {
        subject: 'Starting in 15 Minutes — Join HEARTCODE 2026 Day 2',
        lead: 'The Zoom room is opening now for Day 2. Click below to join.',
        day: 'day2',
      };
  }
}

function renderMeetingBlockHtml(label: string, m: MeetingDetails): string {
  return `
    <div style="border:1px solid #E2E8F2;padding:18px;margin:16px 0;background:#F7F9FC;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0052E5;">${escapeHtml(label)}</p>
      <p style="margin:0 0 4px;font-size:16px;font-weight:700;color:#0A1448;">${escapeHtml(m.dateLabel)}</p>
      <p style="margin:0 0 12px;font-size:14px;color:#334166;">${escapeHtml(m.timeLabel)} (Africa/Lagos) · ${escapeHtml(m.platform)}</p>
      <p style="margin:0 0 4px;font-size:13px;color:#334166;"><strong>Meeting ID:</strong> ${escapeHtml(m.meetingId)}</p>
      <p style="margin:0 0 14px;font-size:13px;color:#334166;"><strong>Passcode:</strong> ${escapeHtml(m.passcode)}</p>
      <a href="${escapeHtml(m.joinUrl)}" style="display:inline-block;background:#0052E5;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;">
        Join ${escapeHtml(label)} on Zoom
      </a>
    </div>
  `;
}

function renderMeetingBlockText(label: string, m: MeetingDetails): string {
  return `${label}\n${m.dateLabel} | ${m.timeLabel} (Africa/Lagos)\nPlatform: ${m.platform}\nMeeting ID: ${m.meetingId}\nPasscode: ${m.passcode}\nJoin URL: ${m.joinUrl}`;
}

export async function sendEmailReminder(
  target: NotificationTarget,
  meetings: MeetingsConfig
): Promise<ChannelResult> {
  if (!target.emailConsent) {
    return { status: 'skipped_no_consent', error: 'Participant did not grant email reminder consent.' };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return {
      status: 'not_configured',
      error: 'Missing RESEND_API_KEY or EMAIL_FROM server environment variables.',
    };
  }

  const meta = describeTrigger(target.trigger);
  const includedBlocksHtml =
    meta.day === 'day1'
      ? renderMeetingBlockHtml('DAY 1', meetings.day1)
      : meta.day === 'day2'
        ? renderMeetingBlockHtml('DAY 2', meetings.day2)
        : renderMeetingBlockHtml('DAY 1', meetings.day1) +
          renderMeetingBlockHtml('DAY 2', meetings.day2);

  const includedBlocksText =
    meta.day === 'day1'
      ? renderMeetingBlockText('DAY 1', meetings.day1)
      : meta.day === 'day2'
        ? renderMeetingBlockText('DAY 2', meetings.day2)
        : `${renderMeetingBlockText('DAY 1', meetings.day1)}\n\n${renderMeetingBlockText('DAY 2', meetings.day2)}`;

  const portalSectionHtml = target.portalUrl
    ? `<p style="margin:18px 0 0;font-size:13px;color:#334166;">Personal Event Access Portal: <a href="${escapeHtml(
        target.portalUrl
      )}" style="color:#0052E5;">${escapeHtml(target.portalUrl)}</a></p>`
    : '';

  const html = `
    <div style="font-family:'DM Sans',Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FFFFFF;color:#0A1448;">
      <p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:0.06em;color:#E6007E;">HEARTCODE 2026</p>
      <h1 style="margin:0 0 12px;font-size:22px;color:#0A1448;">Hello ${escapeHtml(target.fullName)},</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334166;">${escapeHtml(meta.lead)}</p>
      ${includedBlocksHtml}
      ${portalSectionHtml}
      <hr style="border:none;border-top:1px solid #E2E8F2;margin:24px 0;" />
      <p style="margin:0;font-size:12px;color:#556282;">HEARTCODE 2026 — The Knowledge &amp; Human Advancement Experience · Hosted by Ambassador Heartcode.</p>
    </div>
  `;

  const text = [
    `Hello ${target.fullName},`,
    '',
    meta.lead,
    '',
    includedBlocksText,
    target.portalUrl ? `\nEvent Access Portal: ${target.portalUrl}` : '',
    '',
    'HEARTCODE 2026 — Hosted by Ambassador Heartcode',
  ].join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [target.email],
        subject: meta.subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      return { status: 'failed', error: `Resend HTTP ${res.status}: ${body.slice(0, 240)}` };
    }

    const data = (await res.json()) as { id?: string };
    return { status: 'sent', error: '', providerMessageId: data.id };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message : 'Email provider request failed.',
    };
  }
}

function normalizePhoneForWhatsApp(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export async function sendWhatsAppReminder(
  target: NotificationTarget,
  meetings: MeetingsConfig
): Promise<ChannelResult> {
  if (!target.whatsappConsent) {
    return {
      status: 'skipped_no_consent',
      error: 'Participant did not grant WhatsApp reminder consent.',
    };
  }

  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return {
      status: 'not_configured',
      error:
        'Missing WHATSAPP_CLOUD_TOKEN or WHATSAPP_PHONE_NUMBER_ID server environment variables.',
    };
  }

  const meta = describeTrigger(target.trigger);
  const templateName =
    target.trigger === 'immediate'
      ? process.env.WHATSAPP_TEMPLATE_WELCOME || 'heartcode_registration_confirmation'
      : process.env.WHATSAPP_TEMPLATE_REMINDER || 'heartcode_session_reminder';
  const languageCode = process.env.WHATSAPP_TEMPLATE_LANG || 'en_US';

  const meeting = meta.day === 'day2' ? meetings.day2 : meetings.day1;
  const to = normalizePhoneForWhatsApp(target.whatsapp);
  if (to.length < 7) {
    return { status: 'failed', error: 'Invalid WhatsApp phone number format.' };
  }

  const parameters =
    target.trigger === 'immediate'
      ? [
          { type: 'text', text: target.fullName },
          { type: 'text', text: `${meetings.day1.dateLabel} · ${meetings.day1.timeLabel}` },
          { type: 'text', text: target.portalUrl || meetings.day1.joinUrl },
        ]
      : [
          { type: 'text', text: target.fullName },
          { type: 'text', text: meta.day === 'day2' ? 'Day 2 (30 Dec)' : 'Day 1 (29 Dec)' },
          { type: 'text', text: meeting.timeLabel },
          { type: 'text', text: meeting.joinUrl },
        ];

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: templateName,
            language: { code: languageCode },
            components: [
              {
                type: 'body',
                parameters,
              },
            ],
          },
        }),
      }
    );

    if (!res.ok) {
      const body = await res.text();
      return {
        status: 'failed',
        error: `WhatsApp Cloud API HTTP ${res.status}: ${body.slice(0, 240)}`,
      };
    }

    const data = (await res.json()) as { messages?: Array<{ id?: string }> };
    return {
      status: 'sent',
      error: '',
      providerMessageId: data.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message : 'WhatsApp Cloud API request failed.',
    };
  }
}
