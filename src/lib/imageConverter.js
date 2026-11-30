/**
 * Utility to convert image files to AVIF format with fallback to WebP in the browser.
 * Reduces image file weight drastically while preserving high visual quality.
 *
 * Format priority:
 * 1. AVIF (Next-gen compression, ~80% smaller than JPG/PNG)
 * 2. WebP (Universal modern support, ~60-70% smaller)
 * 3. Original file (Fallback if browser cannot encode modern formats or non-image)
 */

export async function convertImageToAvifOrWebp(file, options = {}) {
  const {
    quality = 0.85,
    maxWidth = 2560,
    maxHeight = 2560,
  } = options;

  // 1. Guard clauses: Ensure browser environment and valid image
  if (typeof window === 'undefined' || !file) {
    return file;
  }

  // If not an image (e.g. video files mp4/webm), do not convert
  if (!file.type || !file.type.startsWith('image/')) {
    return file;
  }

  // Skip SVGs (vectors) and GIFs (which may be animated)
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file;
  }

  // If already AVIF, no need to re-encode
  if (file.type === 'image/avif') {
    return file;
  }

  try {
    // 2. Load image into an HTMLImageElement
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    await new Promise((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = (err) => reject(new Error('Failed to decode image: ' + err));
      img.src = objectUrl;
    });

    // 3. Compute target dimensions maintaining aspect ratio
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > maxWidth || height > maxHeight) {
      if (width / maxWidth > height / maxHeight) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      } else {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }
    }

    // 4. Draw onto canvas
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(objectUrl);
      return file;
    }

    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(objectUrl);

    // 5. Try encoding to AVIF first
    let finalBlob = null;
    let finalExt = 'avif';

    const avifBlob = await new Promise((resolve) => {
      try {
        canvas.toBlob((blob) => resolve(blob), 'image/avif', quality);
      } catch {
        resolve(null);
      }
    });

    if (avifBlob && avifBlob.type === 'image/avif') {
      finalBlob = avifBlob;
      finalExt = 'avif';
    } else {
      // 6. Fallback to WebP
      const webpBlob = await new Promise((resolve) => {
        try {
          canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
        } catch {
          resolve(null);
        }
      });

      if (webpBlob && webpBlob.type === 'image/webp') {
        finalBlob = webpBlob;
        finalExt = 'webp';
      }
    }

    // 7. If modern conversion succeeded, wrap in a File object
    if (finalBlob) {
      const baseName = file.name
        ? file.name.substring(0, file.name.lastIndexOf('.')) || file.name
        : 'image';
      const newFileName = `${baseName}.${finalExt}`;

      try {
        return new File([finalBlob], newFileName, {
          type: finalBlob.type,
          lastModified: Date.now(),
        });
      } catch {
        finalBlob.name = newFileName;
        return finalBlob;
      }
    }

    // Fallback to original file if neither supported
    return file;
  } catch (err) {
    console.warn('Image conversion failed, proceeding with original file:', err);
    return file;
  }
}
