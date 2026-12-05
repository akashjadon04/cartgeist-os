import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';

const hasCloudinaryConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('file') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }

    const uploadPromises = files.map(async (file) => {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64Data = buffer.toString('base64');
      const fileUri = `data:${file.type || 'application/octet-stream'};base64,${base64Data}`;

      if (!hasCloudinaryConfig) {
        return fileUri;
      }

      return new Promise<string>((resolve, reject) => {
        cloudinary.uploader.upload(
          fileUri,
          { folder: 'chat_attachments', resource_type: 'auto' },
          (error: any, result: any) => {
            if (error) reject(error);
            else if (result) resolve(result.secure_url);
            else reject(new Error('Cloudinary upload failed cleanly'));
          }
        );
      });
    });

    const secureUrls = await Promise.all(uploadPromises);
    return NextResponse.json({ urls: secureUrls });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to upload files' },
      { status: 500 }
    );
  }
}
