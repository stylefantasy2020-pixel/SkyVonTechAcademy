# SkyVon Tech Academy — Phase 1 Security Specification

## 1. Data Invariants
1. A user profile in `/users/{uid}` can only be read or modified by its owner (`request.auth.uid == uid`) or a verified admin. Self-assigned `admin` roles are forbidden.
2. Public catalog collections (`/courses`, `/batches`, `/notices`) are read-only for visitors and students; only verified admins can create, update, or delete them.
3. An admission record in `/admissions/{admissionId}` requires `applicantUid == request.auth.uid` and initial `status == 'new'`. Applicants cannot mark themselves `'admitted'`.
4. Enrollments (`/enrollments/{enrollmentId}`) and attendance logs (`/attendance/{attendanceId}`) are readable strictly by the owning student (`studentUid`), the explicitly linked guardian (`guardianUid`), or a verified admin.
5. Guardian links (`/guardianLinks/{linkCode}`) are issued by the owning student (`status == 'open'`, `guardianUid == ''`). A guardian can only submit a `'pending'` claim on an `'open'` code and cannot self-approve (`'approved'` requires student owner or admin).
6. All document IDs match `^[a-zA-Z0-9_\-]+$` (length ≤ 128). Every string and array enforces explicit `.size()` bounds. All `createdAt` / `updatedAt` timestamps must match `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Admin Privilege Escalation**: Student creates `/users/{uid}` with `role: "admin"`. → DENIED.
2. **Email Spoofing**: Unverified token (`email_verified: false`) with admin email attempts write to `/courses`. → DENIED.
3. **Shadow Field Injection**: Admission created with extra ghost field `isApproved: true`. → DENIED.
4. **Admission State Shortcutting**: Student creates admission with `status: "admitted"`. → DENIED.
5. **Cross-User PII Read**: Authenticated Student A reads `/users/{studentBUid}`. → DENIED.
6. **Unauthorized List Scraping**: Non-admin runs unfiltered `list` on `/enrollments`. → DENIED.
7. **Self-Approved Guardian Link**: Guardian updates `/guardianLinks/{code}` directly to `status: "approved"`. → DENIED.
8. **Orphan Enrollment**: Admin/user attempts enrollment referencing non-existent `batchId` or `courseId`. → DENIED.
9. **ID Poisoning**: Creating document with 200-char ID or invalid characters (`../hack`). → DENIED.
10. **Client Timestamp Forgery**: Creating admission with forged `createdAt` timestamp instead of `request.time`. → DENIED.
11. **Value Poisoning**: Updating `feePaid` to a string or negative number, or `syllabus` array > 8 items. → DENIED.
12. **Terminal State Tampering**: Applicant tries to update an admission after status is `'admitted'` or `'rejected'`. → DENIED.
