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
 * 🔴 22 December 2026 — dayra badhaya
 * ─────────────────────────────────
 * Ads reviewer ki nazar se dekha to do aur waise hi bina-proof dawe mile:
 *   • "512+ sold" jaisa number — ye bhi seed file se aaya tha, asli order se nahi
 *   • "Inclusive of all taxes (18% GST)" — jabki GST registration hai hi nahi
 * Dono ab isi button se saaf hote hain. soldCount asli order par apne aap
 * badhta rahega (order.service.ts), bas jhootha starting number hat jayega.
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
import type { Prisma } from '@prisma/client';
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
  const DIRTY: Prisma.ProductWhereInput = {
    deletedAt: null,
    OR: [
      { ratingCount: { gt: 0 } },
      { soldCount: { gt: 0 } },
      { taxRate: { gt: 0 } },
    ],
  };

  const before = await prisma.product.findMany({
    where: DIRTY,
    select: {
      id: true, name: true, slug: true,
      ratingAvg: true, ratingCount: true, soldCount: true, taxRate: true,
    },
    orderBy: { ratingCount: 'desc' },
  });

  if (before.length === 0) {
    return NextResponse.json({
      cleared: 0,
      removedReviews: 0,
      products: [],
      message: 'Pehle se saaf hai — kisi product par rating, sold count ya GST nahi hai.',
    });
  }

  const removedReviews = before.reduce((sum, p) => sum + p.ratingCount, 0);
  const removedSold = before.reduce((sum, p) => sum + p.soldCount, 0);
  const removedGst = before.filter((p) => Number(p.taxRate) > 0).length;

  const result = await prisma.product.updateMany({
    where: DIRTY,
    data: { ratingAvg: 0, ratingCount: 0, soldCount: 0, taxRate: 0 },
  });

  try {
    await logAudit({
      actorId: session!.user.id,
      action: 'product.clear_unverified_claims',
      entityType: 'PRODUCT',
      entityId: 'bulk',
      beforeData: before,
      afterData: { cleared: result.count, removedReviews, removedSold, removedGst },
    });
  } catch {
    /* Audit log fail ho to bhi kaam ruknaa nahi chahiye. */
  }

  /* Jo page rating dikhate the un sab ko dobara banao. */
  revalidatePath('/products');
  revalidatePath('/');
  for (const p of before) revalidatePath(`/products/${p.slug}`);

  const parts = [
    removedReviews > 0 ? `${removedReviews} nakli review` : null,
    removedSold > 0 ? `${removedSold} "sold" count` : null,
    removedGst > 0 ? `${removedGst} product ka GST dawa` : null,
  ].filter(Boolean);

  return NextResponse.json({
    cleared: result.count,
    removedReviews,
    removedSold,
    removedGst,
    products: before.map((p) => ({
      name: p.name,
      slug: p.slug,
      was: [
        p.ratingCount > 0 ? `${Number(p.ratingAvg).toFixed(1)} ★ / ${p.ratingCount} review` : null,
        p.soldCount > 0 ? `${p.soldCount}+ sold` : null,
        Number(p.taxRate) > 0 ? `${Number(p.taxRate)}% GST` : null,
      ].filter(Boolean).join(' · '),
    })),
    message: `${result.count} product saaf ho gaye (${parts.join(', ')} hata).`,
  });
}
