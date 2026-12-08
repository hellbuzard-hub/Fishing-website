import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function Forbidden() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <ShieldAlert className="size-12 text-blaze-500" aria-hidden />
      <h1 className="mt-4 text-2xl font-extrabold text-navy-900">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-slate-600">This area is for store staff only.</p>
      <Link href="/" className="btn-cta mt-8">
        Back to the shop
      </Link>
    </main>
  );
}
