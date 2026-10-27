import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

function secretsMatch(received: string | null, expected: string): boolean {
  if (!received) return false;

  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  return (
    receivedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

export async function POST(request: Request) {
  const expectedSecret = process.env.STOREFRONT_REVALIDATION_SECRET;

  if (!expectedSecret) {
    return NextResponse.json(
      { message: 'Storefront cache revalidation is not configured' },
      { status: 503 },
    );
  }

  if (!secretsMatch(request.headers.get('x-storefront-revalidation-secret'), expectedSecret)) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  revalidateTag('storefront-setting');
  revalidateTag('storefront-homepage');
  revalidatePath('/');

  return NextResponse.json({ revalidated: true });
}
