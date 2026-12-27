export interface CompressedDocImage {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  width: number;
  height: number;
  sizeBytes: number;
}

const MAX_BINARY_BYTES = 650_000; // comfortably under 700KB rule limit & 1MB Firestore doc cap
const MAX_DATA_URL_LENGTH = 900_000;

function estimateBase64Bytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Compresses an uploaded CNIC, license, or vehicle registration image while keeping
 * text crisp and readable. Prioritizes preserving resolution (up to 1600px wide) before
 * lowering quality so printed numbers and faces stay legible for admin verification.
 */
export async function compressDocumentImage(file: File): Promise<CompressedDocImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a JPG, PNG, or WebP image file.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is larger than 15 MB. Please choose a smaller photo.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read image file. Try a different photo.'));
      el.src = objectUrl;
    });

    const maxWidths = [1600, 1400, 1200, 1000, 840];
    const qualities = [0.84, 0.76, 0.68, 0.6, 0.52];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser image processing is unavailable.');
    }

    const mimeType: 'image/jpeg' = 'image/jpeg';

    for (const maxW of maxWidths) {
      const scale = Math.min(1, maxW / Math.max(img.naturalWidth, img.naturalHeight));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of qualities) {
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const sizeBytes = estimateBase64Bytes(dataUrl);
        if (sizeBytes <= MAX_BINARY_BYTES && dataUrl.length <= MAX_DATA_URL_LENGTH) {
          return { dataUrl, mimeType, width, height, sizeBytes };
        }
      }
    }

    throw new Error(
      'Unable to compress this photo small enough while keeping text readable. Please crop closer to the document and try again.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}
