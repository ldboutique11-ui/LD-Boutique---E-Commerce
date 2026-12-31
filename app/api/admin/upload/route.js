import { handleUpload } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { rpc } from '@/lib/supabase';

// Browser uploads product photos/videos straight to Vercel Blob; this route only issues the upload token to logged-in admins
export async function POST(request) {
  const body = await request.json();
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const ok = await rpc('admin_check', { p_token: clientPayload || '' });
        if (!ok) throw new Error('Unauthorized');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/quicktime', 'video/webm', 'application/pdf'],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
