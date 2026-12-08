"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [idx, setIdx] = useState(0);

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={idx}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            drag={images.length > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) setIdx((i) => (i + 1) % images.length);
              if (info.offset.x > 60) setIdx((i) => (i - 1 + images.length) % images.length);
            }}
          >
            <Image
              src={images[idx]}
              alt={idx === 0 ? name : `${name} — view ${idx + 1}`}
              fill
              unoptimized
              priority={idx === 0}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="pointer-events-none object-cover"
            />
          </motion.div>
        </AnimatePresence>
      </div>
      {images.length > 1 && (
        <div className="mt-4 flex gap-3" role="tablist" aria-label="Product images">
          {images.map((src, i) => (
            <button
              key={src}
              role="tab"
              aria-selected={i === idx}
              aria-label={`Image ${i + 1}`}
              onClick={() => setIdx(i)}
              className={`relative size-20 overflow-hidden rounded-xl bg-white ring-2 transition ${
                i === idx ? "ring-blaze-500" : "ring-slate-200 hover:ring-slate-400"
              }`}
            >
              <Image src={src} alt="" fill unoptimized sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
