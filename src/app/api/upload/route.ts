import { NextResponse } from 'next/server';
import { uploadAndOptimizeFile } from '@/lib/storage/image-service';
import { prisma } from '@/lib/db';
import {
  ALLOWED_UPLOAD_BUCKETS,
  authorizeUpload,
  sanitizeUploadFolder,
} from '@/lib/upload-permission';

export const runtime = 'nodejs';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Authenticated image upload endpoint.
 * Converts images to .webp with Sharp (quality: 80) and uploads them to Supabase Storage.
 * Optionally links the image to a Product (requires the manage:products permission).
 */
export async function POST(request: Request) {
  const auth = await authorizeUpload();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.status === 401 ? 'غير مصرح' : 'ليست لديك صلاحية الرفع' },
      { status: auth.status, headers: NO_STORE },
    );
  }

  try {
    const formData = await request.formData();
    const file = (formData.get('image') || formData.get('file')) as File | null;
    const requestedBucket = String(formData.get('bucket') || 'product-images');
    const folder = sanitizeUploadFolder(String(formData.get('folder') || ''));
    const productId = String(formData.get('productId') || '') || undefined;
    const isMain = formData.get('isMain') === 'true';

    if (!file || typeof file === 'string') {
      return NextResponse.json(
        { success: false, error: 'لم يتم العثور على أي ملف صورة في الطلب' },
        { status: 400, headers: NO_STORE },
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, error: 'حجم الملف يتجاوز الحد المسموح (10MB)' },
        { status: 413, headers: NO_STORE },
      );
    }

    if (!(ALLOWED_UPLOAD_BUCKETS as readonly string[]).includes(requestedBucket)) {
      return NextResponse.json(
        { success: false, error: 'حاوية التخزين غير مسموحة' },
        { status: 400, headers: NO_STORE },
      );
    }

    if (productId) {
      const productAuth = await authorizeUpload('manage:products');
      if (!productAuth.ok) {
        return NextResponse.json(
          { success: false, error: 'ليست لديك صلاحية تعديل المنتجات' },
          { status: 403, headers: NO_STORE },
        );
      }
    }

    const result = await uploadAndOptimizeFile({
      file,
      filename: file.name,
      bucket: requestedBucket,
      folder,
      quality: 80,
      forceWebp: true,
    });

    if (!result.success || !result.url) {
      return NextResponse.json(
        { success: false, error: result.error || 'فشل رفع ومعالجة الصورة' },
        { status: 500, headers: NO_STORE },
      );
    }

    let productImage = null;
    if (productId) {
      try {
        const productExists = await prisma.product.findUnique({
          where: { id: productId },
          select: { id: true },
        });

        if (productExists) {
          productImage = await prisma.productImage.create({
            data: {
              productId,
              url: result.url,
              isMain,
              type: isMain ? 'PRIMARY' : 'GALLERY',
              alt: file.name.replace(/\.[^/.]+$/, ''),
            },
          });
        }
      } catch (dbError) {
        console.warn('Could not attach image to product in DB:', dbError);
      }
    }

    return NextResponse.json(
      {
        success: true,
        url: result.url,
        publicUrl: result.url,
        fileName: result.fileName,
        format: result.format || 'webp',
        originalSize: result.originalSize,
        optimizedSize: result.optimizedSize,
        savedPercentage: result.savedPercentage,
        productImage,
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error('API /api/upload error:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ داخلي أثناء معالجة الصورة' },
      { status: 500, headers: NO_STORE },
    );
  }
}
