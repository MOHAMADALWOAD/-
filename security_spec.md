# Security Specification — المدرج (Al-Mudarraj)

## Data Invariants
1. Public catalog data (`matches`, `articles`) contains zero PII and is readable by everyone, but writable only by verified admins.
2. Admin access is granted strictly when `request.auth.token.email_verified == true` AND either:
   - `request.auth.token.email == 'mdthr6250@gmail.com'` (bootstrapped owner admin), OR
   - `/admins/$(request.auth.uid)` exists.
3. Users cannot self-assign admin roles in `/admins/{uid}` or shadow fields in any document.
4. All document IDs match `^[a-zA-Z0-9_\-]+$` and are bounded to 128 characters.
5. `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on write.
6. User preferences (`/userPrefs/{userId}`) are strictly owner-only (`request.auth.uid == userId`), bounded in array/map size.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated create on `/matches/m1` -> DENIED
2. Non-admin signed-in user updating `/matches/m1` score -> DENIED
3. Spoofed email (`mdthr6250@gmail.com`) with `email_verified: false` -> DENIED
4. Non-admin creating `/admins/{uid}` with `{ role: "admin" }` -> DENIED
5. Shadow field injection (`isSuperAdmin: true`) on `/matches/m1` -> DENIED
6. Oversized title (500 chars) on `/articles/a1` -> DENIED
7. Invalid status enum (`status: "hacked"`) on `/matches/m1` -> DENIED
8. Negative score (`homeScore: -3`) on `/matches/m1` -> DENIED
9. Forged `createdAt` timestamp from client clock on `/matches/m1` -> DENIED
10. Cross-user read on `/userPrefs/otherUid` -> DENIED
11. Cross-user write on `/userPrefs/otherUid` with mismatched `ownerId` -> DENIED
12. Unbounded `events` list (> 40 items) on `/matches/m1` -> DENIED
