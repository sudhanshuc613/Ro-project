'use client';

/**
 * 🔴 21 December 2026
 * Ek click me saare product ke bina-proof dawe zero kar deta hai:
 * rating, review count, "N+ sold" number aur GST ka dawa.
 *
 * Kyun: 4 product par database me 4,173 "review" padi thi jo kabhi kisi
 * customer ne likhi hi nahi. Google Ads account "Unacceptable business
 * practices" par band hai, aur bina support wali rating us policy ka
 * seedha case hai. Maalik ko database kholne ki zarurat na pade, isliye
 * ye button.
 *
 * Confirm do baar poochhta hai kyunki ye kaam wapas nahi hota.
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface ClearedProduct {
  name: string;
  slug: string;
  was: string;
}

export default function ClearRatingsButton({ withRatings }: { withRatings: number }) {
  /* `withRatings` = kitne product par rating / sold count / GST me se kuch bhi laga hai */
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<ClearedProduct[] | null>(null);

  async function run() {
    const ok = window.confirm(
      `${withRatings} product par bina proof wale dawe lage hain.\n\n`
      + 'Sab hata diye jayenge:\n'
      + '  • rating aur review count -> 0\n'
      + '  • "N+ sold" number -> 0\n'
      + '  • GST ka dawa -> hat jayega\n\n'
      + 'Page par star, sold badge aur GST line apne aap gayab ho jayengi.\n'
      + 'Ye wapas nahi hoga. Aage badhein?',
    );
    if (!ok) return;

    setBusy(true);
    try {
      const res = await fetch('/api/admin/products/clear-ratings', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message ?? 'Nahi hua');
        return;
      }
      setDone(data.products ?? []);
      toast.success(data.message ?? 'Ho gaya');
      router.refresh();
    } catch {
      toast.error('Network problem — dobara koshish karein');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <p className="font-display text-sm font-bold text-emerald-800">
          ✅ Ho gaya &mdash; {done.length} product saaf
        </p>
        <ul className="mt-2 space-y-1">
          {done.map((p) => (
            <li key={p.slug} className="text-xs text-emerald-900">
              {p.name} &mdash; pehle {p.was}, ab kuch nahi
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-emerald-800">
          Live page par 1-2 minute me dikhega. Ctrl+F5 dabakar check kar lijiye.
        </p>
      </div>
    );
  }

  if (withRatings === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-semibold text-navy-700">
          ✅ Saaf hai &mdash; kisi product par rating, &quot;sold&quot; number ya GST ka dawa nahi hai.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
      <p className="font-display text-sm font-bold text-navy-700">
        ⚠️ {withRatings} product par bina proof wale dawe lage hain
      </p>
      <p className="mt-1 text-xs leading-relaxed text-amber-900">
        Rating, &quot;N+ sold&quot; ka number aur &quot;18% GST&quot; &mdash; ye teeno
        database me pade hain. Na kisi customer ne review likha, na itni bikri hui,
        na aapka GST registration hai. Google Ads ki policy me ye
        &quot;misrepresentation&quot; hai. Ek click me sab hat jayega &mdash; star,
        sold badge aur GST line page par apne aap gayab ho jayengi.
      </p>
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="mt-3 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
      >
        {busy ? 'Hata raha hoon…' : 'Rating, sold count aur GST — sab hata do'}
      </button>
    </div>
  );
}
