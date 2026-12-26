export const MAX_AVATAR_DATA_URL_LENGTH = 80000;
export const MAX_RAW_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB raw upload limit
export const AVATAR_DATA_URL_REGEX = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg']);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g)$/i;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = src;
  });
}

function drawSquareCrop(
  img: HTMLImageElement,
  size: number,
  fillWhite: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  if (fillWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.clearRect(0, 0, size, size);
  }

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  const cropSide = Math.min(naturalW, naturalH);
  const srcX = Math.max(0, (naturalW - cropSide) / 2);
  const srcY = Math.max(0, (naturalH - cropSide) / 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, srcX, srcY, cropSide, cropSide, 0, 0, size, size);
  return canvas;
}

/**
 * Validates, center-crops, and compresses a user-selected PNG/JPG file into
 * a compact data URL safe for storing inside `/users/{uid}` in Firestore.
 */
export async function processAvatarFile(file: File): Promise<string> {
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
  if (file.size > MAX_RAW_AVATAR_BYTES) {
    throw new Error('Image is too large. Please select a file under 5 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);

    // Try PNG first when user uploaded a PNG so transparent avatars stay crisp
    if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
      for (const size of [256, 192, 128]) {
        const pngCanvas = drawSquareCrop(img, size, false);
        const pngUrl = pngCanvas.toDataURL('image/png');
        if (pngUrl.length <= MAX_AVATAR_DATA_URL_LENGTH && AVATAR_DATA_URL_REGEX.test(pngUrl)) {
          return pngUrl;
        }
      }
    }

    // Fallback (or JPG uploads): crisp JPEG compression on a clean white background
    const attempts: Array<{ size: number; quality: number }> = [
      { size: 256, quality: 0.84 },
      { size: 256, quality: 0.72 },
      { size: 224, quality: 0.68 },
      { size: 192, quality: 0.65 },
      { size: 160, quality: 0.6 },
    ];
    for (const attempt of attempts) {
      const jpgCanvas = drawSquareCrop(img, attempt.size, true);
      const jpgUrl = jpgCanvas.toDataURL('image/jpeg', attempt.quality);
      if (jpgUrl.length <= MAX_AVATAR_DATA_URL_LENGTH && AVATAR_DATA_URL_REGEX.test(jpgUrl)) {
        return jpgUrl;
      }
    }

    throw new Error('Could not compress this image small enough. Please try another PNG or JPG photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Returns the custom uploaded avatar when present, otherwise falls back to the Gmail photo.
 */
export function resolveAvatarUrl(
  profile: { photoDataUrl?: string } | null | undefined,
  googlePhotoUrl?: string | null,
): string | undefined {
  const custom = profile?.photoDataUrl?.trim();
  if (custom && AVATAR_DATA_URL_REGEX.test(custom)) {
    return custom;
  }
  return googlePhotoUrl || undefined;
}
