import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

function getStrapiUrl(): string {
  return (process.env.NEXT_PUBLIC_STRAPI_URL || 'https://api.2cscomplexes.com').replace(/\/+$/, '');
}

/**
 * Same-origin streaming proxy for public Strapi /uploads/* academic documents & calendars.
 * Prevents cross-origin X-Frame-Options blocking when previewing PDFs on the public /academic page.
 */
export async function GET(request: NextRequest) {
  const rawPath = request.nextUrl.searchParams.get('path') || '';
  const download = request.nextUrl.searchParams.get('download') === '1';
  const fileName = request.nextUrl.searchParams.get('name') || '';

  // Strictly allow only Strapi /uploads/* paths (or URLs hosted on our own Strapi origin)
  const strapiOrigin = getStrapiUrl();
  let targetUrl = '';
  if (rawPath.startsWith('/uploads/') && !rawPath.includes('..')) {
    targetUrl = `${strapiOrigin}${rawPath}`;
  } else if (rawPath.startsWith(`${strapiOrigin}/uploads/`) && !rawPath.includes('..')) {
    targetUrl = rawPath;
  } else {
    return new Response('Forbidden path', { status: 403 });
  }

  const forwardHeaders: Record<string, string> = {};
  const range = request.headers.get('range');
  if (range) forwardHeaders['Range'] = range;

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers: forwardHeaders,
      cache: 'no-store',
    });

    if (!upstream.ok && upstream.status !== 206) {
      return new Response('File not found', { status: upstream.status });
    }

    const headers = new Headers();
    for (const key of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const val = upstream.headers.get(key);
      if (val) headers.set(key, val);
    }

    const safeFileName = (fileName || rawPath.split('/').pop() || 'document.pdf').replace(/["\r\n]/g, '_');
    const encodedName = encodeURIComponent(safeFileName);
    headers.set(
      'Content-Disposition',
      `${download ? 'attachment' : 'inline'}; filename="${safeFileName.replace(/[^\x20-\x7E]/g, '_')}"; filename*=UTF-8''${encodedName}`
    );
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('Cache-Control', 'public, max-age=300');

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (err) {
    console.error('[public-file proxy] Error:', err);
    return new Response('Upstream file unavailable', { status: 502 });
  }
}
