"use client";

import dynamic from "next/dynamic";

// three.js needs the browser (WebGL) — load it client-side only, in its own chunk.
const City3D = dynamic(() => import("@/components/three/City3D").then((m) => m.City3D), {
  ssr: false,
  loading: () => <div className="card h-[62vh] min-h-[420px] animate-pulse" aria-label="3D модель жүктелуде" />,
});

export function City3DLoader() {
  return <City3D />;
}
