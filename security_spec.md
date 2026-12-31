# Security Specification — SF PG2 Maintenance (F/FS/MT/219)

## 1. Data Invariants
1. **Default Deny**: Any Firestore path not explicitly matched is denied (`read, write: false`).
2. **PII Isolation**: User email addresses are stored only in `/users/{userId}` and can only be read by the document owner (`request.auth.uid == userId`) or a verified Admin. Blanket `list` on `/users` is denied.
3. **No Self-Assigned Privileges**: Users cannot assign themselves `Admin` role during `/users/{userId}` creation (`incoming().role == 'Foreman'`) and cannot modify `role` or `uid` on update. Admin status is verified via `request.auth.token.email_verified == true` against the bootstrapped email or `/admins/{uid}`.
4. **Report Ownership & Query Enforcement**: Every `/reports/{reportId}` document has an immutable `ownerId` matching `request.auth.uid` on create. `allow get` and `allow list` strictly check `resource.data.ownerId == request.auth.uid || isAdmin()`.
5. **Verified Users for Writes**: All create/update/delete operations require `request.auth.token.email_verified == true`.
6. **Temporal Integrity**: Server timestamp fields (`createdAt`, `updatedAt` on users; `createdAtServer`, `updatedAtServer` on reports) must equal `request.time`.
7. **Strict Keys & Bounded Sizes**: Every string has `.size()` caps, every list has `.size()` caps plus element-type checks on index 0, and every document enforces `keys().hasAll(...)` and `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of `/reports`**: `{ auth: null, op: 'list', path: 'reports' }`
2. **Cross-user PII read**: `{ auth: 'userB', op: 'get', path: 'users/userA' }`
3. **Self-assigned Admin on signup**: `{ auth: 'userA', op: 'create', path: 'users/userA', data: { role: 'Admin', ... } }`
4. **Shadow field on user create**: `{ auth: 'userA', op: 'create', path: 'users/userA', data: { isVerified: true, ... } }`
5. **Spoofed admin email (unverified)**: `{ auth: { email: 'arya041100@gmail.com', email_verified: false }, op: 'list', path: 'reports' }`
6. **Poisoned document ID**: `{ auth: 'userA', op: 'create', path: 'reports/bad$id!with spaces' }`
7. **Spoofed `ownerId` on report create**: `{ auth: 'userA', op: 'create', path: 'reports/RPT-1', data: { ownerId: 'userB', ... } }`
8. **Shadow field on report update**: `{ auth: 'userA', op: 'update', path: 'reports/RPT-1', data: { approvedBySystem: true } }`
9. **Mutating immutable `ownerId` on report update**: `{ auth: 'userA', op: 'update', path: 'reports/RPT-1', data: { ownerId: 'userB' } }`
10. **Client-forged server timestamp**: `{ auth: 'userA', op: 'create', path: 'reports/RPT-1', data: { createdAtServer: '2020-01-01T00:00:00Z' } }`
11. **Oversized string / Denial of Wallet**: `{ auth: 'userA', op: 'create', path: 'reports/RPT-1', data: { namaUnit: 'x'.repeat(5000) } }`
12. **Client write to `/admins`**: `{ auth: 'userA', op: 'create', path: 'admins/userA', data: { active: true } }`
