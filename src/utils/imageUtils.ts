export function readAndCompressImage(
  file: File,
  maxWidth = 420,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('অনুগ্রহ করে একটি সঠিক ছবি (JPG, PNG, WebP) নির্বাচন করুন।'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onerror = () => {
      cleanup();
      reject(new Error('ছবিটি লোড করা যায়নি।'));
    };

    img.onload = () => {
      try {
        let currentWidth = maxWidth;
        let currentQuality = quality;
        let output = '';

        for (let attempt = 0; attempt < 6; attempt += 1) {
          const scale = img.width > currentWidth ? currentWidth / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanup();
            reject(new Error('ছবি প্রসেস করা যায়নি।'));
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);

          output = canvas.toDataURL('image/webp', currentQuality);
          if (!output.startsWith('data:image/webp')) {
            output = canvas.toDataURL('image/jpeg', currentQuality);
          }

          if (output.length <= 140000) break;
          currentWidth = Math.max(120, Math.round(currentWidth * 0.72));
          currentQuality = Math.max(0.32, currentQuality - 0.12);
        }

        if (output.length > 195000) {
          cleanup();
          reject(new Error('ছবিটির ফাইল সাইজ অনেক বড়। ছোট একটি ছবি বেছে নিন।'));
          return;
        }

        cleanup();
        resolve(output);
      } catch {
        cleanup();
        reject(new Error('ছবিটি কমপ্রেস করতে সমস্যা হয়েছে।'));
      }
    };

    img.src = objectUrl;
  });
}

function isMeaninglessAutoFilename(rawBase: string): boolean {
  const normalized = rawBase.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length < 2) return true;
  // Pure numeric gallery IDs or timestamps (e.g. 1000004548, 1795499080846, 123456 789)
  if (/^[\d\s]+$/.test(normalized)) return true;
  // Phone camera / screenshot / messenger / downloaded generic names
  if (
    /^(screenshot|screen shot|screen|img|pxl|dsc|dcim|vid|mvimg|fb img|received|photo|image|pic|picture|download|untitled|whatsapp image|wa\d+)[\s\d_-]*$/i.test(
      normalized
    ) ||
    /^(screenshot|img|pxl|dsc|fb_img|whatsapp image)[\s_-]+\d+/i.test(normalized)
  ) {
    return true;
  }
  // Hex hashes or UUIDs
  if (/^[0-9a-f]{12,}$/i.test(normalized.replace(/\s+/g, ''))) return true;
  return false;
}

function formatCleanName(rawBase: string): string {
  if (isMeaninglessAutoFilename(rawBase)) return '';

  const cleaned = rawBase
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((word) => {
      if (/^[a-z]/.test(word) && word === word.toLowerCase()) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      return word;
    })
    .join(' ');
}

export function extractTitleFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^./\\]+$/, '');
  return formatCleanName(withoutExt);
}

export function extractTitleFromUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    const segment = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    const decoded = decodeURIComponent(segment);
    return extractTitleFromFilename(decoded);
  } catch {
    const parts = url.trim().split('/').filter(Boolean);
    const last = parts[parts.length - 1]?.split('?')[0] ?? '';
    return extractTitleFromFilename(last);
  }
}
