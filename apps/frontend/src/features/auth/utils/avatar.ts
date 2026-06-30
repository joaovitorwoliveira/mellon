const MAX_AVATAR_BYTES = 512_000;
const MAX_AVATAR_DIMENSION = 512;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read image'));
    };
    img.src = url;
  });
}

function canvasToDataUrl(canvas: HTMLCanvasElement, type: string): string | null {
  if (type === 'image/png') return canvas.toDataURL('image/png');
  return canvas.toDataURL('image/jpeg', 0.85);
}

async function compressAvatar(file: File): Promise<string> {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_AVATAR_DIMENSION / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process image');

  ctx.drawImage(img, 0, 0, width, height);

  const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const dataUrl = canvasToDataUrl(canvas, outputType);
  if (!dataUrl) throw new Error('Could not process image');
  return dataUrl;
}

export function readAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Choose an image file'));
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      reject(new Error('Image must be under 512 KB'));
      return;
    }

    void compressAvatar(file)
      .then(resolve)
      .catch(() => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('Could not read image'));
        };
        reader.onerror = () => reject(reader.error ?? new Error('Could not read image'));
        reader.readAsDataURL(file);
      });
  });
}
