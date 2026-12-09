# Efetiva Já — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` stores student `email` and `displayName`. Only the owning user (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may read it. Non-admins can never `list` `/users`.
2. **Zero Self-Promotion**: A non-admin student cannot create or update their own profile with `role: 'admin'`, nor set `accessStatus: 'approved'` unless their verified Google email exists as active in `/authorizedEmails` (on create) or they redeem a valid active `/accessCodes/{code}` (on update from `'pending'`).
3. **Master Gate on Attempts**: `/users/{userId}/attempts/{attemptId}` can only be created when the parent `/users/{userId}` document exists and has `accessStatus == 'approved'` (or caller is admin). Attempts are immutable once created.
4. **Secret Code & Email Protection**: `/accessCodes` and `/authorizedEmails` and `/appSettings` are strictly admin-only for reads and writes; server-side rule evaluation uses `get()`/`exists()` during user redemption without exposing codes or pre-authorized emails to students.
5. **Temporal & Volumetric Integrity**: Every string field enforces strict `.size()` bounds; every array enforces `.size()` and first-element type validation; `createdAt`/`updatedAt` strictly equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: Student creates `/users/{uid}` with `role: "admin"`.
2. **Self-Approval Bypass on Create**: Unlisted student creates `/users/{uid}` with `accessStatus: "approved"`.
3. **Shadow Field Injection**: Student updates `/users/{uid}` adding ghost field `isPremium: true`.
4. **Role Escalation on Update**: Approved student updates `/users/{uid}` changing `role` to `"admin"`.
5. **Invalid Access Code Redemption**: Pending student updates `accessStatus` to `"approved"` with `redeemedCode: "FAKE-CODE"`.
6. **Revoked User Code Bypass**: Revoked student (`accessStatus: "revoked"`) tries to redeem a code to re-approve themselves.
7. **PII Cross-Read**: Student A attempts `get` on `/users/{studentB}` or `list` on `/users`.
8. **Unapproved Attempt Creation**: Pending student attempts to create `/users/{uid}/attempts/{attemptId}`.
9. **Spoofed UserId on Attempt**: Approved student A attempts to write `/users/{studentA}/attempts/{id}` with `userId: studentB`.
10. **Client Timestamp Forgery**: Student writes `createdAt` with a client-supplied timestamp instead of `serverTimestamp()`.
11. **ID Poisoning / Resource Exhaustion**: Writing document with 500-char ID or 10KB `displayName` or 500-element `wrongQuestionIds` array.
12. **Unverified Admin Email Spoof**: Caller with matching admin email string but `email_verified: false` tries to list `/users` or write `/accessCodes`.
