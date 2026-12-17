/**
 * update-seo-titles.mjs — EK BAAR chalane wali script.
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * 🔴 YE KYUN ZAROORI HAI (17 Dec 2026 — ye galti pakdi gayi)
 * ──────────────────────────────────────────────────────────
 * Homepage aur /service-patna ka <title> CODE se nahi, DATABASE se aata hai.
 *
 *     src/lib/seo/metadata.ts : const title = row?.metaTitle || fallback.title
 *                                             ^^^^^^^^^^^^^^
 *                                             DB jeetta hai, code haarta hai
 *
 * prisma/seed.ts me in dono ka row pehle se bana hua hai, aur seed ka
 * `update: {}` jaan-boojh kar khaali hai (taaki live site par owner ke
 * haath se kiye gaye badlav seed dobara chalne par mit na jayein).
 *
 * Natija: sirf naya code deploy karne se title NAHI badlega. Ye script wahi
 * do row update karti hai — aur kuch nahi chhoti.
 *
 * ── YE SCRIPT KYA KARTI HAI ───────────────────────────────────────────────
 *   • sirf 2 row (path = '/' aur '/service-patna')
 *   • sirf 2 column (meta_title, meta_description)
 *   • kuch delete nahi, koi naya row nahi, koi aur page nahi
 *   • pehle purana dikhati hai, phir naya — aap screen par dekh sakte hain
 *   • dobara chala denge to kuch nahi bigdega (idempotent)
 *
 * ── KAISE CHALAYEIN ───────────────────────────────────────────────────────
 *   npm run seo:titles
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/* 🔴 Ye wahi text hai jo prisma/seed.ts me bhi likha hai. Do jagah alag na
   ho jaye isliye badalte waqt DONO jagah badalna. */
const ROWS = [
  {
    path: '/',
    metaTitle: 'Aqua Perl — RO Service in Patna · ₹200 Visit, 90 Min',
    metaDescription:
      'Patna me RO repair, installation aur AMC — ₹200 visit charge, 90 minute me technician, sab brand, 30-din warranty. Call 8969821440.',
  },
  {
    path: '/service-patna',
    metaTitle: 'Water Purifier Repair Patna — 83 Area, 21 Brand',
    metaDescription:
      'Water purifier repair in Patna by a local RO service centre. ₹200 visit, same-day, genuine parts, 30-day warranty on the work. Call 8969821440.',
  },
];

async function main() {
  console.log('\n─────────────────────────────────────────────────────────');
  console.log(' SEO TITLE UPDATE — sirf 2 page, sirf title + description');
  console.log('─────────────────────────────────────────────────────────\n');

  let changed = 0;
  let already = 0;

  for (const r of ROWS) {
    const before = await prisma.seoMetadata.findUnique({ where: { path: r.path } });

    if (!before) {
      /* Row hai hi nahi — matlab code ka fallback pehle se chal raha hai.
         Naya row banane ki zaroorat nahi, warna aage admin se badalna
         mushkil ho jayega. Sirf bata dete hain. */
      console.log(`  —  ${r.path}`);
      console.log('     DB me row nahi hai. Code ka naya title apne aap chalega.\n');
      continue;
    }

    if (before.metaTitle === r.metaTitle && before.metaDescription === r.metaDescription) {
      console.log(`  ✓  ${r.path}  — pehle se sahi hai, kuch nahi badla\n`);
      already += 1;
      continue;
    }

    console.log(`  →  ${r.path}`);
    console.log(`     PURANA : ${before.metaTitle}`);
    console.log(`     NAYA   : ${r.metaTitle}`);

    await prisma.seoMetadata.update({
      where: { path: r.path },
      data: { metaTitle: r.metaTitle, metaDescription: r.metaDescription },
    });
    console.log('     ✅ update ho gaya\n');
    changed += 1;
  }

  console.log('─────────────────────────────────────────────────────────');
  console.log(`  Badle gaye: ${changed}    Pehle se sahi: ${already}`);
  console.log('─────────────────────────────────────────────────────────\n');
}

main()
  .catch((e) => {
    console.error('\n❌ FAIL:', e.message, '\n');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
