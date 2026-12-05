import { NextResponse } from 'next/server';
import type { UploadedFileMeta } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || '';
    const items: UploadedFileMeta[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const files = formData.getAll('file');
      for (const entry of files) {
        if (entry instanceof File) {
          const isText = /\.(md|txt|csv|json)$/i.test(entry.name) || entry.type.startsWith('text/') || entry.type.includes('json');
          const rawPreview = isText ? (await entry.text()).slice(0, 600) : undefined;
          items.push({
            id: `upl-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 899)}`,
            name: entry.name,
            size: entry.size,
            type: entry.type || 'application/octet-stream',
            uploadedAt: new Date().toISOString(),
            preview: rawPreview,
          });
        }
      }
    } else {
      const body = (await req.json()) as {
        name?: string;
        size?: number;
        type?: string;
        content?: string;
      };
      items.push({
        id: `upl-${Date.now().toString(36)}`,
        name: body.name || 'attachment.json',
        size: body.size ?? (body.content ? body.content.length : 128),
        type: body.type || 'application/json',
        uploadedAt: new Date().toISOString(),
        preview: body.content?.slice(0, 600),
      });
    }

    return NextResponse.json({ ok: true, files: items });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 400 }
    );
  }
}
