import { MAX_PHOTO_BYTES } from './photos';

/** Makes a photo smaller in the browser. This saves mobile data, and it drops hidden details such as the place where the photo was taken. */
export async function shrinkPhoto(file: File, { square = false } = {}): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('We could not open this photo. Use a JPG, PNG or WebP file.'); });
  const side = Math.min(image.width, image.height);
  const [w, h] = square ? [side, side] : [image.width, image.height];
  const [left, top] = [(image.width - w) / 2, (image.height - h) / 2];
  for (const [size, quality] of square ? [[480, 0.85]] : [[1600, 0.82], [1600, 0.68], [1200, 0.65], [900, 0.6]]) {
    const scale = Math.min(1, size / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(image, left, top, w, h, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_PHOTO_BYTES) return blob;
  }
  throw new Error('This photo is too large. Try another one.');
}

export async function uploadPhoto(file: File, options?: { square?: boolean }): Promise<string> {
  const body = await shrinkPhoto(file, options);
  const r = await fetch('/api/photos', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body });
  const reply = (await r.json().catch(() => ({}))) as { id?: string; error?: string };
  if (!r.ok || !reply.id) throw new Error(reply.error || 'We could not save the photo. Please try again.');
  return reply.id;
}
