import { AVATAR_DATA_URL_REGEX } from './avatar';
import { COURSE_IMAGE_MAP } from './seed-data';
import type { Course, CourseImageKey } from './types';

export const MAX_COURSE_IMAGE_DATA_URL_LENGTH = 180000;
const MAX_RAW_COURSE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB raw upload limit

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg']);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g)$/i;

export const COURSE_PRESET_IMAGES: Array<{ key: CourseImageKey; label: string }> = [
  { key: 'kids', label: 'Kids Coding' },
  { key: 'game', label: 'Game & App' },
  { key: 'frontend', label: 'Frontend Web' },
  { key: 'web', label: 'Full-Stack Web' },
  { key: 'python', label: 'Python' },
  { key: 'robotics', label: 'Robotics' },
];

export interface CoursePricing {
  regularFee: number;
  discountFee: number;
  effectiveFee: number;
  hasDiscount: boolean;
  discountPercent: number;
}

export function getCoursePricing(
  course: Pick<Course, 'feeBdt' | 'discountFeeBdt'>,
): CoursePricing {
  const regularFee = Math.max(0, Number(course.feeBdt) || 0);
  const rawDiscount = Number(course.discountFeeBdt) || 0;
  const hasDiscount = rawDiscount > 0 && rawDiscount < regularFee;
  const effectiveFee = hasDiscount ? rawDiscount : regularFee;
  const discountPercent =
    hasDiscount && regularFee > 0 ? Math.round(((regularFee - rawDiscount) / regularFee) * 100) : 0;

  return {
    regularFee,
    discountFee: hasDiscount ? rawDiscount : 0,
    effectiveFee,
    hasDiscount,
    discountPercent,
  };
}

export function resolveCourseImage(
  course: Pick<Course, 'imageKey' | 'imageDataUrl'>,
): string {
  const custom = course.imageDataUrl?.trim();
  if (custom && AVATAR_DATA_URL_REGEX.test(custom)) {
    return custom;
  }
  return COURSE_IMAGE_MAP[course.imageKey] || COURSE_IMAGE_MAP.web;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = src;
  });
}

function drawCoverCrop(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  ctx.fillStyle = '#0b1f3a';
  ctx.fillRect(0, 0, targetW, targetH);

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const srcRatio = srcW / srcH;
  const dstRatio = targetW / targetH;

  let cropW = srcW;
  let cropH = srcH;
  let cropX = 0;
  let cropY = 0;

  if (srcRatio > dstRatio) {
    cropW = srcH * dstRatio;
    cropX = (srcW - cropW) / 2;
  } else {
    cropH = srcW / dstRatio;
    cropY = (srcH - cropH) / 2;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);
  return canvas;
}

/**
 * Validates, center-crops to 4:3, and compresses a course banner PNG/JPG into
 * a compact data URL safe for storing in Firestore `/courses/{courseId}`.
 */
export async function processCourseImageFile(file: File): Promise<string> {
  const hasAllowedMime = ALLOWED_MIME_TYPES.has(file.type);
  const hasAllowedExt = ALLOWED_EXTENSIONS.test(file.name);

  if (!hasAllowedMime && !hasAllowedExt) {
    throw new Error('Please choose a PNG or JPG image file.');
  }
  if (file.type && !hasAllowedMime) {
    throw new Error('Only PNG and JPG images are supported.');
  }
  if (file.size === 0) {
    throw new Error('The selected file appears to be empty.');
  }
  if (file.size > MAX_RAW_COURSE_IMAGE_BYTES) {
    throw new Error('Image is too large. Please select a file under 5 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const attempts: Array<{ w: number; h: number; q: number }> = [
      { w: 640, h: 480, q: 0.82 },
      { w: 640, h: 480, q: 0.72 },
      { w: 560, h: 420, q: 0.7 },
      { w: 480, h: 360, q: 0.66 },
      { w: 400, h: 300, q: 0.62 },
    ];

    for (const { w, h, q } of attempts) {
      const canvas = drawCoverCrop(img, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (
        dataUrl.length <= MAX_COURSE_IMAGE_DATA_URL_LENGTH &&
        AVATAR_DATA_URL_REGEX.test(dataUrl)
      ) {
        return dataUrl;
      }
    }

    throw new Error('Could not compress this image small enough. Please try another PNG or JPG.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
