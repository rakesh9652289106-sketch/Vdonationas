import { NextRequest, NextResponse } from 'next/server';

/**
 * Legacy Express proxy retired in favor of:
 *   - Direct Supabase client + RLS for data reads/writes
 *   - Vercel Serverless API routes / Supabase Edge Functions for secret-key logic
 *
 * If a separate backend is temporarily needed, set BACKEND_URL in your environment.
 */
async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> | { path: string[] } },
  method: 'GET' | 'POST'
) {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return NextResponse.json(
      {
        error: 'Legacy Express proxy has been retired.',
        message: 'Use Supabase directly or Vercel API routes / Supabase Edge Functions.',
      },
      { status: 410 }
    );
  }

  try {
    const resolvedParams = await Promise.resolve(context.params);
    const subpath = resolvedParams.path ? resolvedParams.path.join('/') : '';
    const search = request.nextUrl.search || '';
    const targetUrl = `${backendUrl.replace(/\/$/, '')}/api/v1/${subpath}${search}`;

    const res = await fetch(targetUrl, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? await request.text() : undefined,
      cache: 'no-store',
    });

    const raw = await res.text();
    try {
      return NextResponse.json(JSON.parse(raw), { status: res.status });
    } catch {
      return NextResponse.json({ data: raw }, { status: res.status });
    }
  } catch (err) {
    console.warn(`[Proxy ${method}] Forward failed:`, err);
    return NextResponse.json({ error: 'Upstream backend connection failure' }, { status: 502 });
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> | { path: string[] } }
) {
  return handleProxy(request, context, 'GET');
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> | { path: string[] } }
) {
  return handleProxy(request, context, 'POST');
}
