# TDC 300 Security Specification & Dirty Dozen Audit

## Data Invariants
1. Every `students/{userId}` document can only be created or read by `request.auth.uid == userId` with `email_verified == true` (or authorized Teacher / Super Admin `omulandovictor1@gmail.com`). Students cannot add items to `approvedRedoTopicIds`; only an authorized Teacher/Admin can grant a redo slot.
2. `students/{userId}/drafts/{topicId}` requires the parent `students/{userId}` document to exist and restricts read/write strictly to `request.auth.uid == userId`.
3. `submissions/{submissionId}` binds `uid == request.auth.uid` and `studentEmail == request.auth.token.email`, requires `resultsReleased == false`, `teacherComment == ''`, and `analyzedAtMs == 0` on student creation, and blocks students from releasing results or changing scores. Only authorized Teachers/Admins can set `resultsReleased = true` or modify marks and teacher comments.
4. `redoRequests/{requestId}` binds `uid == request.auth.uid`, forces `status == 'pending'` on student create, and restricts approval/rejection updates strictly to authorized Teachers/Admins.
5. `rosterInvites/{inviteId}` restricts teacher-role invite creation to `isSuperAdmin()` (`omulandovictor1@gmail.com`), allows authorized teachers to add/view student invites, and restricts any user read/update strictly to their own verified email (`resource.data.email == request.auth.token.email.lower()`).
6. `teacherDirectory/{userId}` requires a matching verified `rosterInvites` document with `role == 'teacher'` and the user's verified email, preventing self-escalation.
7. All IDs match `^[a-zA-Z0-9_\-]+$` with length <= 128; all strings and lists have explicit `.size()` boundaries.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated read/write**: Read `/submissions/sub_1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified email write**: Create `/students/uid_1` with `email_verified == false` -> `PERMISSION_DENIED`.
3. **Spoofed admin email (unverified)**: List `/submissions` with `email: "omulandovictor1@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
4. **UID spoofing on profile**: Create `/students/uid_2` as `uid_1` with `data.uid = "uid_2"` -> `PERMISSION_DENIED`.
5. **Shadow / ghost field injection**: Create `/students/uid_1` with extra key `isAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
6. **Student self-releasing results**: Create or update `/submissions/sub_1` as student with `resultsReleased: true` -> `PERMISSION_DENIED`.
7. **Student self-approving redo**: Update `/students/uid_1` to add `'topic1'` into `approvedRedoTopicIds` -> `PERMISSION_DENIED`.
8. **Student approving own redoRequest**: Update `/redoRequests/req_1` with `status: 'approved'` as non-teacher -> `PERMISSION_DENIED`.
9. **Co-teacher privilege escalation**: Create `/teacherDirectory/uid_1` without a Super Admin teacher invite in `/rosterInvites` -> `PERMISSION_DENIED`.
10. **PII scrape on rosterInvites**: `list /rosterInvites` as student without filtering to own verified email -> `PERMISSION_DENIED`.
11. **ID poisoning & forged timestamps**: Write `/submissions/<150-char-junk-id>` or `submittedAt != request.time` -> `PERMISSION_DENIED`.
12. **Blanket collection scrape**: `list /submissions` as non-teacher student without `where('uid', '==', auth.uid)` -> `PERMISSION_DENIED`.
