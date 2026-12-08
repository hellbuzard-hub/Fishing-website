import type { Metadata } from "next";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { signOutAction } from "@/app/(store)/account/actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · CastLine & Lure" },
  robots: { index: false, follow: false },
};

/**
 * Admin shell. The layout itself holds no data; every page and server action
 * calls requireAdmin() (the proxy is only the first line of defence).
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="bg-topo-dark bg-navy-900 text-white md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0">
        <div className="flex items-center justify-between gap-3 p-4 md:flex-col md:items-start md:gap-6 md:p-5">
          <div>
            <Logo dark />
            <p className="mt-1 text-[11px] font-bold tracking-widest text-chartreuse-400 uppercase">Back office</p>
          </div>
          <form action={signOutAction} className="md:order-last md:mt-auto">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
        <div className="px-4 pb-3 md:px-5">
          <Suspense>
            <AdminNav />
          </Suspense>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}>{children}</Suspense>
      </main>
    </div>
  );
}
