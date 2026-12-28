import { z } from 'zod';
import type { Timestamp } from 'firebase/firestore';

export type DeliveryMode = 'hybrid' | 'offline' | 'online';
export type UserRole = 'student' | 'guardian';
export type Language = 'en' | 'bn';
export type CourseCategory = 'Young Creators' | 'Web & Code' | 'Robotics';
export type CourseImageKey = 'kids' | 'web' | 'robotics' | 'python' | 'game' | 'frontend';
export type AdmissionStatus = 'new' | 'contacted' | 'admitted' | 'rejected';
export type EnrollmentStatus = 'active' | 'completed' | 'paused';
export type FeeStatus = 'paid' | 'partial' | 'due';
export type AttendanceStatus = 'present' | 'absent' | 'late';
export type BatchStatus = 'open' | 'running' | 'completed';
export type NoticeAudience = 'all' | 'students' | 'guardians';
export type GuardianLinkStatus = 'open' | 'pending' | 'approved' | 'revoked';
export type InstructorStatus = 'approved' | 'suspended';

export interface Instructor {
  emailKey: string;
  displayName: string;
  email: string;
  specialization: string;
  assignedCourseIds: string[];
  status: InstructorStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  studentCode: string;
  linkedStudentUid: string;
  linkedStudentName: string;
  preferredLang: Language;
  photoDataUrl?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  titleBn: string;
  subtitle?: string;
  subtitleBn?: string;
  category: CourseCategory;
  description: string;
  descriptionBn: string;
  audience: string;
  durationWeeks: number;
  feeBdt: number;
  discountFeeBdt?: number;
  mode: DeliveryMode;
  imageKey: CourseImageKey;
  imageDataUrl?: string;
  syllabus: string[];
  projects: string[];
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Batch {
  id: string;
  courseId: string;
  courseTitle: string;
  batchCode: string;
  instructorName: string;
  mode: DeliveryMode;
  scheduleText: string;
  campusRoom: string;
  liveMeetingUrl: string;
  recordedPlaylistUrl: string;
  nextClassLabel: string;
  seatLimit: number;
  enrolledCount: number;
  status: BatchStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Admission {
  id: string;
  applicantName: string;
  guardianName: string;
  phone: string;
  email: string;
  applicantUid: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  preferredMode: DeliveryMode;
  message: string;
  status: AdmissionStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Enrollment {
  id: string;
  studentUid: string;
  studentName: string;
  studentCode: string;
  guardianUid: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  batchCode: string;
  mode: DeliveryMode;
  feeTotal: number;
  feePaid: number;
  feeStatus: FeeStatus;
  attendancePresent: number;
  attendanceTotal: number;
  status: EnrollmentStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AttendanceRecord {
  id: string;
  enrollmentId: string;
  courseId?: string;
  batchId: string;
  batchCode: string;
  studentUid: string;
  studentName: string;
  guardianUid: string;
  sessionDate: string;
  sessionTopic: string;
  sessionMode: 'offline' | 'online';
  status: AttendanceStatus;
  note: string;
  recordedByUid: string;
  createdAt?: Timestamp;
}

export interface Notice {
  id: string;
  title: string;
  titleBn: string;
  body: string;
  bodyBn: string;
  audience: NoticeAudience;
  batchCode: string;
  batchId?: string;
  courseId?: string;
  authorUid: string;
  expiresDate?: string;
  createdAt?: Timestamp;
}

export interface GuardianLink {
  linkCode: string;
  studentUid: string;
  studentName: string;
  guardianUid: string;
  guardianName: string;
  status: GuardianLinkStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// Validation schemas synced verbatim with firebase-blueprint.json constraints
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const CODE_REGEX = /^[A-Z0-9-]+$/;
export const TRUSTED_MEETING_URL_REGEX =
  /^https:\/\/(meet\.google\.com|([a-z0-9-]+\.)?zoom\.us|teams\.microsoft\.com|teams\.live\.com|meet\.jit\.si)((?:\/|\?|#).*)?$/;
export const TRUSTED_RECORDING_URL_REGEX =
  /^https:\/\/((www\.|m\.)?youtube\.com|youtu\.be|(www\.|player\.)?vimeo\.com|drive\.google\.com|classroom\.google\.com)((?:\/|\?|#).*)?$/;

export function isTrustedMeetingUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed === '' || (trimmed.length <= 240 && TRUSTED_MEETING_URL_REGEX.test(trimmed));
}

export function isTrustedRecordingUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed === '' || (trimmed.length <= 240 && TRUSTED_RECORDING_URL_REGEX.test(trimmed));
}

export const admissionInputSchema = z.object({
  applicantName: z.string().trim().min(1, 'Name is required').max(100),
  guardianName: z.string().trim().max(100),
  phone: z.string().trim().min(6, 'Valid phone number required').max(32),
  email: z.string().trim().email('Valid email required').max(160),
  courseId: z.string().trim().min(1).max(128).regex(ID_REGEX),
  courseTitle: z.string().trim().min(1).max(120),
  batchId: z.string().trim().max(128),
  preferredMode: z.enum(['hybrid', 'offline', 'online']),
  message: z.string().trim().max(500),
});

export const courseInputSchema = z.object({
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and hyphens only'),
  title: z.string().trim().min(1, 'Course title is required').max(120),
  titleBn: z.string().trim().min(1, 'Bangla course title is required').max(160),
  subtitle: z.string().trim().max(160),
  subtitleBn: z.string().trim().max(220),
  category: z.enum(['Young Creators', 'Web & Code', 'Robotics']),
  description: z.string().trim().min(1, 'Description is required').max(500),
  descriptionBn: z.string().trim().min(1, 'Bangla description is required').max(700),
  audience: z.string().trim().max(80),
  durationWeeks: z.number().min(1).max(104),
  feeBdt: z.number().min(0).max(500000),
  discountFeeBdt: z.number().min(0).max(500000),
  mode: z.enum(['hybrid', 'offline', 'online']),
  imageKey: z.enum(['kids', 'web', 'robotics', 'python', 'game', 'frontend']),
  imageDataUrl: z.string().max(180000).refine(
    (v) => v === '' || /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v),
    'Invalid course image format',
  ),
  syllabus: z.array(z.string().trim().min(1).max(180)).max(8),
  projects: z.array(z.string().trim().min(1).max(180)).max(6),
  isPublished: z.boolean(),
});

export const batchInputSchema = z.object({
  courseId: z.string().trim().min(1).max(128).regex(ID_REGEX),
  courseTitle: z.string().trim().min(1).max(120),
  batchCode: z.string().trim().min(1).max(32).regex(CODE_REGEX),
  instructorName: z.string().trim().min(1).max(100),
  mode: z.enum(['hybrid', 'offline', 'online']),
  scheduleText: z.string().trim().min(1).max(120),
  campusRoom: z.string().trim().max(80),
  liveMeetingUrl: z
    .string()
    .trim()
    .max(240)
    .refine(
      isTrustedMeetingUrl,
      'Use a trusted meeting link (Google Meet, Zoom, Microsoft Teams, or Jitsi).',
    ),
  recordedPlaylistUrl: z
    .string()
    .trim()
    .max(240)
    .refine(
      isTrustedRecordingUrl,
      'Use a trusted video link (YouTube, Vimeo, Google Drive, or Classroom).',
    ),
  nextClassLabel: z.string().trim().max(100),
  seatLimit: z.number().min(1).max(500),
  enrolledCount: z.number().min(0).max(500),
  status: z.enum(['open', 'running', 'completed']),
});

export const attendanceInputSchema = z.object({
  enrollmentId: z.string().trim().min(1).max(128).regex(ID_REGEX),
  sessionDate: z.string().trim().min(8).max(20),
  sessionTopic: z.string().trim().min(1).max(160),
  sessionMode: z.enum(['offline', 'online']),
  status: z.enum(['present', 'absent', 'late']),
  note: z.string().trim().max(240),
});

export const noticeInputSchema = z.object({
  title: z.string().trim().min(1, 'Notice title is required').max(140),
  titleBn: z.string().trim().max(200),
  body: z.string().trim().min(1, 'Notice details are required').max(600),
  bodyBn: z.string().trim().max(800),
  audience: z.enum(['all', 'students', 'guardians']),
  batchCode: z.string().trim().max(32),
  expiresDate: z
    .string()
    .trim()
    .max(10)
    .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Pick a valid expiry date'),
});

export const instructorCreateSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid Gmail address required').max(160),
  displayName: z.string().trim().min(1, 'Full name is required').max(100),
  specialization: z.string().trim().max(120),
  assignedCourseIds: z.array(z.string().trim().min(1).max(128).regex(ID_REGEX)).min(1, 'Select at least one course').max(24),
});

export function emailToDocId(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 128);
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars (5 bits/char, no 0/O/1/I)

function randomCodeChars(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] & 31];
  }
  return out;
}

export function generateStudentCode(_uid?: string): string {
  return `SKY-${randomCodeChars(12)}`;
}

export function generateGuardianLinkCode(): string {
  return `SKY-${randomCodeChars(12)}`;
}

export function sanitizeId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
