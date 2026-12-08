import type { ReactNode } from "react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="bg-topo relative">
      <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-20">
        <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200 sm:p-8">
          <h1 className="text-2xl font-extrabold text-navy-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-11 animate-pulse rounded-xl bg-slate-100" />
      ))}
    </div>
  );
}
