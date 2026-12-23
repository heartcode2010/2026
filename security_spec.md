# HEARTCODE 2026 Security Specification

## 1. Data Invariants
1. Every registration document ID MUST be the 64-character lowercase SHA-256 hex digest of the normalized lowercase email address, matching `data.emailHash`.
2. Public attendees may only `create` a new registration document; `get`, `list`, `update`, and `delete` are denied for non-admins to prevent PII exposure and duplicate overwrites.
3. Duplicate registrations for the same normalized email fail atomically because the document already exists and `update` is denied.
4. `topicsOfInterest` MUST contain between 1 and 9 unique values strictly drawn from the approved Nine Pillars allowlist.
5. `privacyConsent` MUST be boolean `true`, `event` MUST equal `"HEARTCODE 2026"`, and `createdAt` MUST equal server `request.time`.
6. No extra shadow fields (e.g., `role`, `isAdmin`, `verified`, `spamScore`) are allowed on `create`.
7. Organizer access requires `request.auth != null`, `request.auth.token.email_verified == true`, and either the bootstrapped organizer email (`aniebietabasienobong@gmail.com`) or existence in `/admins/{uid}`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection**: Valid registration plus `isAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` rejects extra key).
2. **Duplicate Email Overwrite**: Valid registration targeting an existing `emailHash` -> `PERMISSION_DENIED` (`allow update: if false`).
3. **Forged Document ID**: `registrationId` is `"abc123"` instead of 64-char hex SHA-256 -> `PERMISSION_DENIED` (`isEmailHash` fails).
4. **Mismatched `emailHash` Field**: Valid 64-char `registrationId` but different `data.emailHash` -> `PERMISSION_DENIED`.
5. **Client-Spoofed Timestamp**: `createdAt` set to a past/future client timestamp -> `PERMISSION_DENIED` (`createdAt == request.time`).
6. **Consent Bypass**: `privacyConsent: false` or omitted -> `PERMISSION_DENIED`.
7. **Invalid Pillar Injection**: `topicsOfInterest: ["Hacking"]` -> `PERMISSION_DENIED` (`hasOnly(validPillars())`).
8. **Empty/Oversized Pillar Array**: `topicsOfInterest: []` or 10 elements -> `PERMISSION_DENIED`.
9. **Resource Poisoning String**: `goals` string > 1200 chars or `fullName` > 120 chars -> `PERMISSION_DENIED`.
10. **PII Read/Scrape Attempt**: Unauthenticated or non-admin `get` / `list` on `/registrations` -> `PERMISSION_DENIED`.
11. **Unverified Admin Email Spoof**: Signed-in user with `email: "aniebietabasienobong@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
12. **Client Privilege Escalation on `/admins`**: Authenticated user attempting `create` on `/admins/{uid}` -> `PERMISSION_DENIED`.
