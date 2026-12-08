import Link from "next/link";
import { Logo } from "./logo";

const COLUMNS = [
  {
    title: "Fishing Line",
    links: [
      ["Braided", "/shop?type=BRAIDED"],
      ["Fluorocarbon", "/shop?type=FLUOROCARBON"],
      ["Monofilament", "/shop?type=MONOFILAMENT"],
    ],
  },
  {
    title: "Baits & Lures",
    links: [
      ["Soft Plastics", "/shop?type=SOFT_PLASTIC"],
      ["Crankbaits", "/shop?type=CRANKBAIT"],
      ["Topwater", "/shop?type=TOPWATER"],
      ["Live-Bait Rigs", "/shop?type=LIVE_BAIT_RIG"],
    ],
  },
  {
    title: "By Species",
    links: [
      ["Bass", "/shop?species=BASS"],
      ["Trout", "/shop?species=TROUT"],
      ["Walleye", "/shop?species=WALLEYE"],
      ["Saltwater", "/shop?species=SALTWATER"],
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-topo-dark mt-24 text-white/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div>
          <Logo dark />
          <p className="mt-4 max-w-xs text-sm">
            Line and bait matched to your species, your water and your pound test. Shipped fast from the dock to your
            door.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-bold tracking-wide text-white uppercase">{col.title}</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {col.links.map(([text, href]) => (
                <li key={href}>
                  <Link href={href} className="transition hover:text-chartreuse-400">
                    {text}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs">
        © CastLine &amp; Lure. Payments are processed securely by Stripe.
      </div>
    </footer>
  );
}
