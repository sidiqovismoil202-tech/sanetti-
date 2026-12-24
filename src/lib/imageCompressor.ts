export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  originalKB: number;
  compressedKB: number;
}

const MAX_DATA_URL_LENGTH = 380000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Rasm faylini o'qib bo'lmadi. Boshqa rasm tanlang."));
    };
    img.src = objectUrl;
  });
}

function drawResizedJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
): { dataUrl: string; width: number; height: number } {
  const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Rasmni qayta ishlashda brauzer xatosi yuz berdi.');
  }

  // Transparent PNG larni oq fonga tekislab chizish
  ctx.fillStyle = '#F4F4F5';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width,
    height,
  };
}

export async function compressProductImage(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error("Iltimos, faqat rasm faylini tanlang (JPG, PNG, WebP).");
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Rasm hajmi 20 MB dan katta. Kichikroq rasm yuklang.');
  }

  const img = await loadImage(file);
  const originalKB = Math.max(1, Math.round(file.size / 1024));

  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 760, quality: 0.76 },
    { maxDim: 680, quality: 0.68 },
    { maxDim: 600, quality: 0.6 },
    { maxDim: 520, quality: 0.52 },
    { maxDim: 440, quality: 0.45 },
  ];

  let result = drawResizedJpeg(img, 760, 0.76);
  for (const attempt of attempts) {
    result = drawResizedJpeg(img, attempt.maxDim, attempt.quality);
    if (result.dataUrl.length <= 180000) {
      break;
    }
  }

  if (result.dataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error("Rasmni yetarlicha kichraytirib bo'lmadi. Boshqa rasm tanlang.");
  }

  const base64Bytes = Math.round((result.dataUrl.length * 3) / 4);
  const compressedKB = Math.max(1, Math.round(base64Bytes / 1024));

  return {
    dataUrl: result.dataUrl,
    width: result.width,
    height: result.height,
    originalKB,
    compressedKB,
  };
}
