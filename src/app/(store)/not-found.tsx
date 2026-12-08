import Link from "next/link";
import { Fish } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
      <Fish className="size-12 text-navy-600" aria-hidden />
      <h1 className="mt-4 text-3xl font-extrabold text-navy-900">That one got away</h1>
      <p className="mt-2 text-slate-600">We couldn&apos;t find the page you were looking for.</p>
      <Link href="/shop" className="btn-cta mt-8">
        Back to the Gear Finder
      </Link>
    </div>
  );
}
