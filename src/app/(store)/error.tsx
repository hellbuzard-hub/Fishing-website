"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

/** Store-wide error boundary: friendly message, no internal details shown. */
export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
      <h1 className="text-3xl font-extrabold text-navy-900">Snagged a line</h1>
      <p className="mt-2 text-slate-600">Something went wrong on our end. Please try again.</p>
      {error.digest && <p className="mt-1 font-mono text-xs text-slate-400">Ref: {error.digest}</p>}
      <button onClick={reset} className="btn-cta mt-8">
        <RotateCcw className="size-4" aria-hidden /> Try again
      </button>
    </div>
  );
}
