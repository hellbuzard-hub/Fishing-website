"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Compass, House, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/components/cart/cart-context";

/**
 * Thumb-zone navigation for phones. Hidden on md+ where the header nav shows.
 * Pages that show their own sticky action bar (product detail) hide it.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { count, open, hydrated } = useCart();
  if (pathname.startsWith("/products/")) return null;

  const items = [
    { href: "/", label: "Home", icon: House, active: pathname === "/" },
    { href: "/shop", label: "Gear Finder", icon: Compass, active: pathname.startsWith("/shop") },
    { href: "/account", label: "Account", icon: User, active: pathname.startsWith("/account") },
  ];

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid h-16 grid-cols-4">
        {items.slice(0, 2).map((it) => (
          <NavItem key={it.href} {...it} />
        ))}
        <li>
          <button
            onClick={open}
            className="relative flex h-full w-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-slate-600"
            aria-label={`Open bag, ${count} items`}
          >
            <span className="relative">
              <ShoppingBag className="size-6" aria-hidden />
              {hydrated && count > 0 && (
                <span className="absolute -top-1.5 -right-2.5 grid min-w-5 place-items-center rounded-full bg-blaze-500 px-1 text-[10px] leading-5 font-bold text-white">
                  {count}
                </span>
              )}
            </span>
            Bag
          </button>
        </li>
        <NavItem {...items[2]} />
      </ul>
    </nav>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof House;
  active: boolean;
}) {
  return (
    <li className="relative">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
          active ? "text-navy-900" : "text-slate-500"
        }`}
      >
        {active && (
          <motion.span
            layoutId="bottom-nav-active"
            className="absolute top-0 h-1 w-10 rounded-b-full bg-blaze-500"
            transition={{ type: "spring", stiffness: 500, damping: 40 }}
          />
        )}
        <Icon className="size-6" aria-hidden />
        {label}
      </Link>
    </li>
  );
}
