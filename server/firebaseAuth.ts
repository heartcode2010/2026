import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { MeetingsConfig } from './meetingStore.ts';

export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'aniebietabasienobong@gmail.com'
).toLowerCase();

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

let cachedConfig: FirebaseAppletConfig | null = null;

export function getFirebaseProjectConfig(): FirebaseAppletConfig {
  if (cachedConfig) return cachedConfig;

  const envProjectId = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
  const envDbId =
    process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || process.env.FIREBASE_FIRESTORE_DATABASE_ID;

  if (envProjectId) {
    cachedConfig = {
      projectId: envProjectId,
      firestoreDatabaseId: envDbId || '(default)',
    };
    return cachedConfig;
  }

  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
  cachedConfig = {
    projectId: raw.projectId,
    firestoreDatabaseId: raw.firestoreDatabaseId || '(default)',
  };
  return cachedConfig;
}

const JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

export interface VerifiedAdminUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  idToken: string;
}

export async function verifyAdminBearerToken(
  authHeader: string | undefined
): Promise<VerifiedAdminUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const { projectId } = getFirebaseProjectConfig();
    const { payload } = await jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const emailVerified = payload.email_verified === true;
    const uid = typeof payload.sub === 'string' ? payload.sub : '';

    if (!uid || !email || !emailVerified) return null;
    if (email !== ADMIN_EMAIL) {
      // Allow allowlisted co-organizers in /admins/{uid} verified via caller's ID token
      const checkRes = await fetch(firestoreDocUrl(`admins/${encodeURIComponent(uid)}`), {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!checkRes.ok) return null;
    }

    return { uid, email, emailVerified, idToken };
  } catch {
    return null;
  }
}

export function sha256HexServer(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function firestoreDocUrl(docPath: string): string {
  const { projectId, firestoreDatabaseId } = getFirebaseProjectConfig();
  const dbId = encodeURIComponent(firestoreDatabaseId || '(default)');
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${dbId}/documents/${docPath}`;
}

interface FirestoreField {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  timestampValue?: string;
  mapValue?: { fields?: Record<string, FirestoreField> };
}

interface FirestoreDocResponse {
  fields?: Record<string, FirestoreField>;
}

export interface VerifiedPortalToken {
  tokenHash: string;
  registrationId: string;
  active: boolean;
  fullName: string;
  email: string;
  whatsapp: string;
  emailConsent: boolean;
  whatsappConsent: boolean;
}

export async function verifyPortalAccessToken(
  rawToken: string | undefined
): Promise<VerifiedPortalToken | null> {
  if (!rawToken) return null;
  const trimmed = rawToken.trim();
  if (!/^[a-f0-9]{64}$/i.test(trimmed)) return null;

  const tokenHash = sha256HexServer(trimmed.toLowerCase());
  const url = firestoreDocUrl(`portal_tokens/${tokenHash}`);

  try {
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) return null;

    const doc = (await res.json()) as FirestoreDocResponse;
    const f = doc.fields;
    if (!f) return null;

    const active = f.active?.booleanValue === true;
    const registrationId = f.registrationId?.stringValue ?? '';
    const fullName = f.fullName?.stringValue ?? '';
    const email = f.email?.stringValue ?? '';
    const whatsapp = f.whatsapp?.stringValue ?? '';
    const emailConsent = f.emailConsent?.booleanValue === true;
    const whatsappConsent = f.whatsappConsent?.booleanValue === true;

    if (!registrationId || !fullName) return null;

    return {
      tokenHash,
      registrationId,
      active,
      fullName,
      email,
      whatsapp,
      emailConsent,
      whatsappConsent,
    };
  } catch {
    return null;
  }
}

export async function fetchPortalAccessEnabled(): Promise<boolean | null> {
  try {
    const res = await fetch(firestoreDocUrl('event_config/public_status'), { method: 'GET' });
    if (!res.ok) return null;
    const doc = (await res.json()) as FirestoreDocResponse;
    if (typeof doc.fields?.portalAccessEnabled?.booleanValue === 'boolean') {
      return doc.fields.portalAccessEnabled.booleanValue;
    }
    return null;
  } catch {
    return null;
  }
}

function toFirestoreMeetingMap(m: MeetingsConfig['day1']) {
  return {
    mapValue: {
      fields: {
        title: { stringValue: m.title },
        dateLabel: { stringValue: m.dateLabel },
        timeLabel: { stringValue: m.timeLabel },
        platform: { stringValue: m.platform },
        meetingId: { stringValue: m.meetingId },
        passcode: { stringValue: m.passcode },
        joinUrl: { stringValue: m.joinUrl },
        startIso: { stringValue: m.startIso },
        endIso: { stringValue: m.endIso },
      },
    },
  };
}

export async function persistMeetingsConfigAsAdmin(
  adminIdToken: string,
  config: MeetingsConfig
): Promise<{ ok: boolean; error?: string }> {
  const nowIso = new Date().toISOString();
  try {
    const meetingsRes = await fetch(firestoreDocUrl('meetings/official'), {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminIdToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          portalAccessEnabled: { booleanValue: config.portalAccessEnabled },
          day1: toFirestoreMeetingMap(config.day1),
          day2: toFirestoreMeetingMap(config.day2),
          updatedAt: { timestampValue: nowIso },
        },
      }),
    });

    if (!meetingsRes.ok) {
      const text = await meetingsRes.text();
      return { ok: false, error: `Failed to save meetings config: ${text.slice(0, 200)}` };
    }

    const statusRes = await fetch(firestoreDocUrl('event_config/public_status'), {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminIdToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          portalAccessEnabled: { booleanValue: config.portalAccessEnabled },
          updatedAt: { timestampValue: nowIso },
        },
      }),
    });

    if (!statusRes.ok) {
      const text = await statusRes.text();
      return { ok: false, error: `Failed to save public portal status: ${text.slice(0, 200)}` };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database save failed.' };
  }
}

export async function fetchMeetingsConfigAsAdmin(
  adminIdToken: string
): Promise<MeetingsConfig | null> {
  try {
    const res = await fetch(firestoreDocUrl('meetings/official'), {
      headers: { Authorization: `Bearer ${adminIdToken}` },
    });
    if (!res.ok) return null;
    const doc = (await res.json()) as FirestoreDocResponse;
    const f = doc.fields;
    if (!f) return null;

    const extract = (entry?: FirestoreField) => {
      const mf = entry?.mapValue?.fields;
      if (!mf) return null;
      return {
        title: mf.title?.stringValue ?? '',
        dateLabel: mf.dateLabel?.stringValue ?? '',
        timeLabel: mf.timeLabel?.stringValue ?? '',
        platform: mf.platform?.stringValue ?? 'Zoom',
        meetingId: mf.meetingId?.stringValue ?? '',
        passcode: mf.passcode?.stringValue ?? '',
        joinUrl: mf.joinUrl?.stringValue ?? '',
        startIso: mf.startIso?.stringValue ?? '',
        endIso: mf.endIso?.stringValue ?? '',
      };
    };

    const day1 = extract(f.day1);
    const day2 = extract(f.day2);
    if (!day1 || !day2) return null;

    return {
      portalAccessEnabled: f.portalAccessEnabled?.booleanValue !== false,
      day1,
      day2,
      updatedAtIso: f.updatedAt?.timestampValue ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
