import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import {
  fetchMeetingsConfigAsAdmin,
  fetchPortalAccessEnabled,
  persistMeetingsConfigAsAdmin,
  verifyAdminBearerToken,
  verifyPortalAccessToken,
} from './firebaseAuth.ts';
import {
  getMeetingsConfig,
  setMeetingsConfig,
  validateMeetingDetails,
  type MeetingsConfig,
} from './meetingStore.ts';
import {
  getProviderReadiness,
  sendEmailReminder,
  sendWhatsAppReminder,
  type NotificationTrigger,
} from './notifications.ts';

const VALID_TRIGGERS = new Set<NotificationTrigger>([
  'immediate',
  'day1_48h',
  'day1_24h',
  'day1_1h',
  'day1_15m',
  'day2_48h',
  'day2_24h',
  'day2_1h',
  'day2_15m',
]);

export function createApiRouter() {
  const router = express.Router();

  router.use(express.json({ limit: '100kb' }));

  // Minimal health endpoint (no secrets exposed)
  router.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timezone: 'Africa/Lagos' });
  });

  // Protected Event Access Portal endpoint — server-side verified against Firestore portal_tokens/{sha256(token)}
  const handlePortalMeetings = async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    const rawToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!rawToken) {
      res.status(401).json({
        error: 'Access denied. A valid registered participant access token is required.',
      });
      return;
    }

    const tokenRecord = await verifyPortalAccessToken(rawToken);
    if (!tokenRecord) {
      res.status(401).json({
        error: 'Invalid or unrecognized access token. Please register first or verify your access link.',
      });
      return;
    }

    if (!tokenRecord.active) {
      res.status(403).json({
        error: 'Your event portal access has been disabled by the organizer.',
      });
      return;
    }

    const remoteEnabled = await fetchPortalAccessEnabled();
    const config = getMeetingsConfig();
    const effectiveEnabled = remoteEnabled !== null ? remoteEnabled : config.portalAccessEnabled;

    if (!effectiveEnabled) {
      res.status(403).json({
        error: 'The event access portal is currently closed by the organizer.',
      });
      return;
    }

    res.setHeader('Cache-Control', 'no-store, private');
    res.json({
      authorized: true,
      timezone: 'Africa/Lagos',
      participant: {
        fullName: tokenRecord.fullName,
        emailConsent: tokenRecord.emailConsent,
        whatsappConsent: tokenRecord.whatsappConsent,
      },
      meetings: {
        day1: config.day1,
        day2: config.day2,
      },
    });
  };

  router.get('/portal/meetings', (req, res) => {
    void handlePortalMeetings(req, res);
  });
  router.post('/portal/meetings', (req, res) => {
    void handlePortalMeetings(req, res);
  });

  // Trigger real immediate welcome notification after verified Firestore registration
  router.post('/notifications/welcome', async (req: Request, res: Response) => {
    const body = req.body as { accessToken?: unknown; portalOrigin?: unknown };
    const rawToken = typeof body?.accessToken === 'string' ? body.accessToken.trim() : '';
    const tokenRecord = await verifyPortalAccessToken(rawToken);

    if (!tokenRecord || !tokenRecord.active) {
      res.status(401).json({
        error: 'Unable to verify registration token for welcome notification.',
      });
      return;
    }

    const baseOrigin =
      typeof body?.portalOrigin === 'string' && /^https?:\/\//i.test(body.portalOrigin)
        ? body.portalOrigin.replace(/\/+$/, '')
        : (process.env.APP_URL || '').replace(/\/+$/, '');
    const portalUrl = baseOrigin ? `${baseOrigin}/?portal=1#portal` : undefined;

    const meetings = getMeetingsConfig();
    const target = {
      fullName: tokenRecord.fullName,
      email: tokenRecord.email,
      whatsapp: tokenRecord.whatsapp,
      emailConsent: tokenRecord.emailConsent,
      whatsappConsent: tokenRecord.whatsappConsent,
      trigger: 'immediate' as const,
      portalUrl,
    };

    const [emailResult, whatsappResult] = await Promise.all([
      sendEmailReminder(target, meetings),
      sendWhatsAppReminder(target, meetings),
    ]);

    res.json({
      attemptedAt: new Date().toISOString(),
      email: emailResult,
      whatsapp: whatsappResult,
      providers: getProviderReadiness(),
    });
  });

  // Admin: fetch current meeting settings + notification provider readiness
  router.get('/admin/meetings', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req.headers.authorization);
    if (!admin) {
      res.status(401).json({ error: 'Verified organizer sign-in required.' });
      return;
    }

    const stored = await fetchMeetingsConfigAsAdmin(admin.idToken);
    if (stored) {
      setMeetingsConfig(stored);
    }

    const effective = getMeetingsConfig();
    res.setHeader('Cache-Control', 'no-store, private');
    res.json({
      config: effective,
      providers: getProviderReadiness(),
      persistedInFirestore: Boolean(stored),
    });
  });

  // Admin: update Day 1 / Day 2 meeting details and global portalAccessEnabled toggle
  router.put('/admin/meetings', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req.headers.authorization);
    if (!admin) {
      res.status(401).json({ error: 'Verified organizer sign-in required.' });
      return;
    }

    const body = req.body as Partial<MeetingsConfig>;
    if (typeof body?.portalAccessEnabled !== 'boolean') {
      res.status(400).json({ error: 'portalAccessEnabled boolean is required.' });
      return;
    }

    const day1 = validateMeetingDetails(body.day1);
    const day2 = validateMeetingDetails(body.day2);
    if (!day1 || !day2) {
      res.status(400).json({
        error:
          'Invalid meeting fields. Ensure both Day 1 and Day 2 include valid https:// Zoom URLs, Meeting IDs, passcodes, and ISO timestamps.',
      });
      return;
    }

    const updated = setMeetingsConfig({
      portalAccessEnabled: body.portalAccessEnabled,
      day1,
      day2,
      updatedAtIso: new Date().toISOString(),
    });

    const persistResult = await persistMeetingsConfigAsAdmin(admin.idToken, updated);
    if (!persistResult.ok) {
      res.status(502).json({
        error: persistResult.error || 'Failed to persist settings in Firestore.',
      });
      return;
    }

    res.json({
      ok: true,
      config: updated,
      providers: getProviderReadiness(),
    });
  });

  // Admin: manually resend a notification via Resend / WhatsApp Cloud API (never simulates success)
  router.post('/admin/notifications/resend', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req.headers.authorization);
    if (!admin) {
      res.status(401).json({ error: 'Verified organizer sign-in required.' });
      return;
    }

    const body = req.body as {
      fullName?: unknown;
      email?: unknown;
      whatsapp?: unknown;
      emailConsent?: unknown;
      whatsappConsent?: unknown;
      trigger?: unknown;
      channel?: unknown;
    };

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : '';
    const emailConsent = body.emailConsent === true;
    const whatsappConsent = body.whatsappConsent === true;
    const trigger = typeof body.trigger === 'string' ? (body.trigger as NotificationTrigger) : null;
    const channel = body.channel === 'email' || body.channel === 'whatsapp' ? body.channel : 'both';

    if (!fullName || !email || !trigger || !VALID_TRIGGERS.has(trigger)) {
      res.status(400).json({ error: 'Valid recipient and reminder trigger are required.' });
      return;
    }

    const meetings = getMeetingsConfig();
    const portalOrigin = (process.env.APP_URL || '').replace(/\/+$/, '');
    const target = {
      fullName,
      email,
      whatsapp,
      emailConsent,
      whatsappConsent,
      trigger,
      portalUrl: portalOrigin ? `${portalOrigin}/?portal=1#portal` : undefined,
    };

    const emailResult =
      channel === 'whatsapp' ? null : await sendEmailReminder(target, meetings);
    const whatsappResult =
      channel === 'email' ? null : await sendWhatsAppReminder(target, meetings);

    res.json({
      attemptedAt: new Date().toISOString(),
      email: emailResult,
      whatsapp: whatsappResult,
      providers: getProviderReadiness(),
    });
  });

  // Vercel Cron dispatcher endpoint protected by CRON_SECRET
  router.get('/cron/reminders', (req: Request, res: Response) => {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      res.status(503).json({
        error:
          'CRON_SECRET is not configured. Automated reminder dispatching is paused until server credentials are configured.',
        providers: getProviderReadiness(),
      });
      return;
    }

    const authHeader = req.headers.authorization || '';
    const expected = `Bearer ${cronSecret}`;
    const a = Buffer.from(authHeader);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Unauthorized cron request.' });
      return;
    }

    res.json({
      ok: true,
      checkedAt: new Date().toISOString(),
      timezone: 'Africa/Lagos',
      providers: getProviderReadiness(),
      note: 'Automated batch execution requires RESEND_API_KEY, EMAIL_FROM, WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and a service-level Firestore credential when running outside an admin browser session.',
    });
  });

  return router;
}
