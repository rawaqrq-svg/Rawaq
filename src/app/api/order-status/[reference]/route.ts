import { prisma } from '@/lib/db';
import { enforcePublicRateLimit } from '@/lib/public-rate-limit';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  // Order references are short; throttle lookups to make enumeration impractical.
  const limited = enforcePublicRateLimit(request, 'order-status', { limit: 30, windowMs: 60_000 });
  if (limited) return limited;

  const { reference } = await params;
  const order = await prisma.order.findUnique({
    where: { reference: decodeURIComponent(reference) },
    select: { status: true, fulfillmentStatus: true },
  });

  if (!order) {
    return Response.json({ found: false }, { status: 404 });
  }

  return Response.json(
    { found: true, status: order.status, fulfillmentStatus: order.fulfillmentStatus },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } },
  );
}
