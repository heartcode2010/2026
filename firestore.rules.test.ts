/**
 * HEARTCODE 2026 Firestore Security Rules Verification Spec
 *
 * Documents the Dirty Dozen payload checks against `firestore.rules`.
 * To execute against the local Firebase Emulator Suite:
 *   npm install -D @firebase/rules-unit-testing vitest
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: 'Shadow field injection (isAdmin)',
    operation: 'create',
    path: 'registrations/' + 'a'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'keys().hasOnly(...) blocks undeclared fields',
  },
  {
    name: 'Duplicate registration overwrite',
    operation: 'update',
    path: 'registrations/' + 'a'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'allow update: if false prevents overwriting existing email hashes',
  },
  {
    name: 'Malformed registrationId (non-SHA256)',
    operation: 'create',
    path: 'registrations/not-a-sha256-hash',
    expected: 'PERMISSION_DENIED',
    reason: 'isEmailHash(registrationId) requires 64 lowercase hex chars',
  },
  {
    name: 'Mismatched emailHash field vs document ID',
    operation: 'create',
    path: 'registrations/' + 'a'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'data.emailHash == registrationId must hold',
  },
  {
    name: 'Spoofed createdAt timestamp',
    operation: 'create',
    path: 'registrations/' + 'b'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'data.createdAt == request.time enforces server timestamp',
  },
  {
    name: 'Privacy consent false',
    operation: 'create',
    path: 'registrations/' + 'c'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'data.privacyConsent == true required',
  },
  {
    name: 'Unauthorized topic value in topicsOfInterest',
    operation: 'create',
    path: 'registrations/' + 'd'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'topicsOfInterest.hasOnly(validPillars()) rejects unknown topics',
  },
  {
    name: 'Oversized goals string (>1200 chars)',
    operation: 'create',
    path: 'registrations/' + 'e'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'data.goals.size() <= 1200 enforced',
  },
  {
    name: 'Public get on registration PII',
    operation: 'get',
    path: 'registrations/' + 'a'.repeat(64),
    expected: 'PERMISSION_DENIED',
    reason: 'allow get requires isAdmin()',
  },
  {
    name: 'Public list on registrations collection',
    operation: 'list',
    path: 'registrations',
    expected: 'PERMISSION_DENIED',
    reason: 'allow list requires isAdmin()',
  },
  {
    name: 'Unverified organizer email spoof',
    operation: 'list',
    path: 'registrations',
    expected: 'PERMISSION_DENIED',
    reason: 'isVerifiedAdminEmail checks email_verified == true',
  },
  {
    name: 'Self-write to /admins allowlist',
    operation: 'create',
    path: 'admins/attacker-uid',
    expected: 'PERMISSION_DENIED',
    reason: 'allow create, update, delete: if false on /admins/{adminId}',
  },
] as const;
