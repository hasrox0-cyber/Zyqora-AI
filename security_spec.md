# ZYQORA AI Firestore Security Specification

## 1. Data Invariants
1. Every user profile (`/users/{userId}`) can only be read by its owner (`request.auth.uid == userId`) or an administrator, and users cannot self-assign `role: "admin"` or `plan: "ultimate"` arbitrarily without matching validation/admin checks.
2. Every conversation (`/conversations/{conversationId}`) belongs strictly to `userId == request.auth.uid`, and `userId` and `createdAt` are immutable after creation.
3. Every message (`/conversations/{conversationId}/messages/{messageId}`) requires the parent conversation to exist and belong to `request.auth.uid` (Master Gate `get()`).
4. Every uploaded file (`/uploaded_files/{fileId}`), image record (`/generated_images/{imageId}`), usage record (`/usage_records/{recordId}`), and notification (`/notifications/{notificationId}`) belongs strictly to `userId == request.auth.uid`.
5. `allow list` queries never delegate filtering to the client; every `allow list` rule enforces `resource.data.userId == request.auth.uid || isAdmin()`.
6. Administrative collections (`/admin_settings`, `/admins`, writes to `/system_models`) are strictly gated to `isAdmin()` (including bootstrapped admin email `hasrox0@gmail.com` with `email_verified == true` or `/admins/{uid}`).
7. All document IDs are validated with `isValidId()` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) and all strings enforce explicit `.size()` bounds.
8. Public site configuration (`/public_config/analytics`) holds zero PII, disables `list` queries, allows `get` only on the explicit `analytics` document, and validates `measurementId` against `^(G-[A-Z0-9]{4,20})?$` on admin writes.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/user123` -> `PERMISSION_DENIED`
2. Cross-user read of `/users/victimUid` by `attackerUid` -> `PERMISSION_DENIED`
3. Self-privilege escalation on `/users/attackerUid` setting `role: "admin"` -> `PERMISSION_DENIED`
4. Shadow field injection on `/conversations/c1` (`extraAdminFlag: true`) -> `PERMISSION_DENIED`
5. Identity spoofing on `/conversations/c1` setting `userId: "victimUid"` -> `PERMISSION_DENIED`
6. Oversized document ID (`> 128` chars or invalid chars `../hack`) -> `PERMISSION_DENIED`
7. Client timestamp spoofing (`createdAt != request.time`) -> `PERMISSION_DENIED`
8. Unfiltered list query on `/uploaded_files` without owner match -> `PERMISSION_DENIED`
9. Creating a message in another user's conversation `/conversations/victimConv/messages/m1` -> `PERMISSION_DENIED`
10. Updating immutable `userId` or `createdAt` on `/conversations/c1` -> `PERMISSION_DENIED`
11. Unverified email spoof trying to claim admin access (`email == "hasrox0@gmail.com"`, `email_verified == false`) -> `PERMISSION_DENIED`
12. Non-admin write to `/system_models/gemini-4-hydrogen`, `/admin_settings/global`, or `/public_config/analytics` (or invalid GA4 ID containing script characters) -> `PERMISSION_DENIED`
