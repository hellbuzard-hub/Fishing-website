// Temporary landing page — replaced by the full storefront in step 3.
export default function Home() {
  return (
    <main className="bg-topo-dark flex flex-1 items-center justify-center px-6 py-24 text-white">
      <div className="max-w-xl text-center">
        <p className="text-sm font-semibold tracking-[0.2em] text-chartreuse-400 uppercase">Coming soon</p>
        <h1 className="mt-4 text-5xl font-extrabold tracking-tight">CastLine &amp; Lure</h1>
        <p className="mt-4 text-lg text-white/75">
          Line and bait matched to your species, your water and your pound test.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <span className="btn-cta">Shop Line</span>
          <span className="btn-lime">Shop Baits</span>
        </div>
      </div>
    </main>
  );
}
