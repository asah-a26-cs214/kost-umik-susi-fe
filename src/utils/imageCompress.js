const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DEFAULT_MAX_DIMENSION = 1600;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const DEFAULT_TARGET_BYTES = 500 * 1024;

export function calculateScaledDimensions(width, height, maxDimension = DEFAULT_MAX_DIMENSION) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (w <= 0 || h <= 0) return { width: 0, height: 0, resized: false };
  const largest = Math.max(w, h);
  if (largest <= maxDimension) {
    return { width: w, height: h, resized: false };
  }
  const scale = maxDimension / largest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    resized: true,
  };
}

export function buildCompressedFileName(originalName, mimeType) {
  const base = String(originalName || 'foto-kamar').replace(/\.[^.]+$/, '') || 'foto-kamar';
  if (mimeType === 'image/webp') return `${base}.webp`;
  if (mimeType === 'image/jpeg') return `${base}.jpg`;
  if (mimeType === 'image/png') return `${base}.png`;
  return String(originalName || 'foto-kamar');
}

export function formatCompressionSavings(originalSize, compressedSize) {
  const orig = Number(originalSize) || 0;
  const comp = Number(compressedSize) || 0;
  if (orig <= 0 || comp >= orig) {
    return { savedBytes: 0, savedPercent: 0 };
  }
  const savedBytes = orig - comp;
  const savedPercent = Math.round((savedBytes / orig) * 100);
  return { savedBytes, savedPercent };
}

function loadHtmlImage(file) {
  return new Promise((resolve, reject) => {
    if (typeof Image === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      reject(new Error('Image API unavailable'));
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(null);
      return;
    }
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Mengompresi & mengecilkan dimensi gambar di browser secara otomatis menggunakan Canvas API
 * agar file hasil upload lebih ringan dan hemat bandwidth.
 */
export async function compressImageFile(
  file,
  {
    maxDimension = DEFAULT_MAX_DIMENSION,
    maxBytes = DEFAULT_MAX_BYTES,
    targetBytes = DEFAULT_TARGET_BYTES,
  } = {},
) {
  const originalSize = Number(file?.size) || 0;
  if (!file || !ALLOWED_TYPES.has(file.type) || typeof document === 'undefined') {
    return { file, originalSize, compressedSize: originalSize, compressed: false };
  }

  let bitmap = null;
  try {
    let srcWidth = 0;
    let srcHeight = 0;
    let drawable = null;

    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
      if (bitmap) {
        srcWidth = bitmap.width;
        srcHeight = bitmap.height;
        drawable = bitmap;
      }
    }

    if (!drawable) {
      const htmlImg = await loadHtmlImage(file);
      srcWidth = htmlImg.naturalWidth || htmlImg.width;
      srcHeight = htmlImg.naturalHeight || htmlImg.height;
      drawable = htmlImg;
    }

    const { width, height, resized } = calculateScaledDimensions(srcWidth, srcHeight, maxDimension);
    if (width <= 0 || height <= 0) {
      return { file, originalSize, compressedSize: originalSize, compressed: false };
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, originalSize, compressedSize: originalSize, compressed: false };
    }
    ctx.drawImage(drawable, 0, 0, width, height);

    let bestBlob = null;
    const candidateTypes = ['image/webp', 'image/jpeg'];
    const qualities = [0.82, 0.72, 0.62, 0.52];

    for (const mimeType of candidateTypes) {
      for (const quality of qualities) {
        const blob = await canvasToBlob(canvas, mimeType, quality);
        if (!blob || blob.type !== mimeType) break;
        if (!bestBlob || blob.size < bestBlob.size) {
          bestBlob = blob;
        }
        if (blob.size <= targetBytes) break;
      }
      if (bestBlob && bestBlob.size <= targetBytes) break;
    }

    if (!bestBlob) {
      return { file, originalSize, compressedSize: originalSize, compressed: false };
    }

    const shouldUseCompressed = bestBlob.size < originalSize || resized || originalSize > maxBytes;
    if (!shouldUseCompressed) {
      return { file, originalSize, compressedSize: originalSize, compressed: false };
    }

    const nextName = buildCompressedFileName(file.name, bestBlob.type);
    const compressedFile = new File([bestBlob], nextName, {
      type: bestBlob.type,
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      originalSize,
      compressedSize: compressedFile.size,
      compressed: compressedFile.size < originalSize || resized,
    };
  } catch {
    return { file, originalSize, compressedSize: originalSize, compressed: false };
  } finally {
    if (bitmap && typeof bitmap.close === 'function') {
      bitmap.close();
    }
  }
}

export async function compressImageFiles(files, options = {}) {
  const results = [];
  for (const file of Array.from(files || [])) {
    results.push(await compressImageFile(file, options));
  }
  return results;
}
