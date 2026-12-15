import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

function getStrapiUrl(): string {
  return (process.env.NEXT_PUBLIC_STRAPI_URL || 'https://api.2cscomplexes.com').replace(/\/+$/, '');
}

/**
 * Same-origin streaming proxy for learning-material previews & downloads.
 * Eliminates cross-origin X-Frame-Options / frame-ancestors iframe blocking in browsers
 * while preserving HTTP Range streaming for large 100+ page PDFs and videos.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ticket = request.nextUrl.searchParams.get('ticket');

  if (!id || !/^\d+$/.test(id) || !ticket) {
    return new Response('Missing or invalid material stream parameters', { status: 400 });
  }

  const upstreamUrl = `${getStrapiUrl()}/api/materials/${id}/stream?ticket=${encodeURIComponent(ticket)}`;
  const forwardHeaders: Record<string, string> = {};
  const range = request.headers.get('range');
  if (range) forwardHeaders['Range'] = range;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      headers: forwardHeaders,
      redirect: 'follow',
      cache: 'no-store',
    });

    if (!upstream.ok && upstream.status !== 206) {
      return new Response('Unable to stream file', { status: upstream.status });
    }

    const headers = new Headers();
    const passThrough = [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'content-disposition',
      'cache-control',
    ];
    for (const key of passThrough) {
      const val = upstream.headers.get(key);
      if (val) headers.set(key, val);
    }
    headers.set('X-Frame-Options', 'SAMEORIGIN');

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (err) {
    console.error('[materials/stream proxy] Error:', err);
    return new Response('Upstream stream unavailable', { status: 502 });
  }
}
