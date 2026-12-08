import Link from "next/link";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="CastLine & Lure home">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="15" fill={dark ? "#ffffff" : "#0b1a2e"} />
        <path
          d="M9 7c6 2 9 7 9 13 0 3-2 5-4.5 5S10 23 10.5 21"
          fill="none"
          stroke="#ff6b0f"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="9" cy="7" r="1.8" fill="#d4f53c" />
      </svg>
      <span className={`text-lg leading-none font-extrabold tracking-tight ${dark ? "text-white" : "text-navy-900"}`}>
        CastLine <span className="text-blaze-500">&amp;</span> Lure
      </span>
    </Link>
  );
}
