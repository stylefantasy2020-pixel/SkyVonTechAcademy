/**
 * Phase 0 Security Rules Test Specification for SkyVon Tech Academy.
 * Run with @firebase/rules-unit-testing against the Firestore emulator.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Admin privilege escalation on /users', path: '/users/s1', op: 'create', payload: { role: 'admin' }, expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified admin email spoof on /courses', path: '/courses/c1', op: 'create', auth: { email: 'shourovpower2002@gmail.com', email_verified: false }, expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow field injection on /admissions', path: '/admissions/a1', op: 'create', payload: { isApproved: true }, expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Admission state shortcutting to admitted', path: '/admissions/a1', op: 'create', payload: { status: 'admitted' }, expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Cross-user PII read on /users', path: '/users/s2', op: 'get', auth: { uid: 's1' }, expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Unfiltered list scraping on /enrollments', path: '/enrollments', op: 'list', auth: { uid: 's1' }, expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Guardian self-approving link code', path: '/guardianLinks/SKY-1001', op: 'update', payload: { status: 'approved' }, expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'Orphan enrollment with missing course/batch', path: '/enrollments/e1', op: 'create', payload: { courseId: 'missing', batchId: 'missing' }, expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'ID poisoning with oversized document ID', path: '/admissions/' + 'a'.repeat(160), op: 'create', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Forged createdAt timestamp on /admissions', path: '/admissions/a2', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Oversized syllabus array on /courses', path: '/courses/c2', op: 'create', payload: { syllabus: Array(12).fill('mod') }, expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Applicant modifying finalized admission', path: '/admissions/a3', op: 'update', payload: { message: 'edited' }, expect: 'PERMISSION_DENIED' },
];
