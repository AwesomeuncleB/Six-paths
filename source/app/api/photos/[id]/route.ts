import { loadPhoto } from '@/lib/photo-store';
import { photoId } from '@/lib/photos';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = photoId.test(id) ? await loadPhoto(id) : null;
  if (!photo) return new Response('Not found', { status: 404 });
  return new Response(photo, {
    headers: {
      'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
      // One day, so a photo that somebody removes does not stay in caches for long.
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
