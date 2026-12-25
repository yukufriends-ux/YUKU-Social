const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB input guard

export function readAndCompressImage(
  file: File,
  maxDimension = 640,
  quality = 0.72,
  preserveAlpha = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar (JPG, PNG, SVG, atau WebP).'));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('Ukuran gambar maksimal 8 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('File gambar tidak valid.'));
        return;
      }

      if (preserveAlpha && file.type === 'image/svg+xml') {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(
          preserveAlpha
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality)
        );
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
