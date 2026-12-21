/**
 * POST /api/admin/products/clear-ratings
 *
 * 🔴 21 December 2026 — kyun banaya
 * ─────────────────────────────────
 * 4 product page par rating DATABASE me padi thi (4.7/2051, 4.6/1284,
 * 4.4/742, 4.8/96 — kul 4,173 "review"), jabki website par review likhne
 * ka system hai hi nahi. Ye number seed file se aaye the aur admin panel
 * me inko badalne ka koi raasta nahi tha.
 *
 * Google Ads ne account "Unacceptable business practices" par band kiya
 * hai. Bina support wali rating us policy ka seedha case hai. Isliye
 * maalik ko ek click me sab saaf karne ka tareeka chahiye — database
 * kholne ki zarurat na pade.
 *
 * ratingCount 0 hote hi page par rating apne aap gayab ho jati hai:
 *   • ReviewSummary      -> `if (!count) return "No reviews yet"`
 *   • ProductCard        -> `{product.ratingCount > 0 && ...}`
 *   • productSchema()    -> aggregateRating tabhi judta hai jab count > 0
 * Matlab yahan sirf number zero karna kaafi hai, UI apne aap theek ho jata hai.
 */
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/prisma';
import { authOptions } from '@/lib/auth';
import { logAudit } from '@/server/services/audit.service';

export const dynamic = 'force-dynamic';

export async function POST() {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role;
  if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  /* Pehle ginti kar lo taaki maalik ko dikh sake ki kya-kya hata. */
  const before = await prisma.product.findMany({
    where: { deletedAt: null, ratingCount: { gt: 0 } },
    select: { id: true, name: true, slug: true, ratingAvg: true, ratingCount: true },
    orderBy: { ratingCount: 'desc' },
  });

  if (before.length === 0) {
    return NextResponse.json({
      cleared: 0,
      removedReviews: 0,
      products: [],
      message: 'Pehle se saaf hai — kisi bhi product par rating nahi hai.',
    });
  }

  const removedReviews = before.reduce((sum, p) => sum + p.ratingCount, 0);

  const result = await prisma.product.updateMany({
    where: { deletedAt: null, ratingCount: { gt: 0 } },
    data: { ratingAvg: 0, ratingCount: 0 },
  });

  try {
    await logAudit({
      actorId: session!.user.id,
      action: 'product.clear_ratings',
      entityType: 'PRODUCT',
      entityId: 'bulk',
      beforeData: before,
      afterData: { cleared: result.count, removedReviews },
    });
  } catch {
    /* Audit log fail ho to bhi kaam ruknaa nahi chahiye. */
  }

  /* Jo page rating dikhate the un sab ko dobara banao. */
  revalidatePath('/products');
  revalidatePath('/');
  for (const p of before) revalidatePath(`/products/${p.slug}`);

  return NextResponse.json({
    cleared: result.count,
    removedReviews,
    products: before.map((p) => ({
      name: p.name,
      slug: p.slug,
      was: `${Number(p.ratingAvg).toFixed(1)} ★ / ${p.ratingCount}`,
    })),
    message: `${result.count} product saaf ho gaye (${removedReviews} nakli review hate).`,
  });
}
