"use client";

import { useEffect, useState } from "react";

const COLORS = ["#7c5cff", "#ff5c9d", "#22c55e", "#f59e0b", "#06b6d4"];

/** Lightweight CSS confetti burst. Render with a changing `fireKey` to replay. */
export function Confetti({ fireKey }: { fireKey: number }) {
  const [pieces, setPieces] = useState<{ id: number; left: number; dx: number; rot: number; delay: number; color: string; size: number }[]>([]);
  useEffect(() => {
    if (!fireKey) return;
    const start = setTimeout(() => {
      setPieces(
        Array.from({ length: 70 }, (_, i) => ({
          id: fireKey * 100 + i,
          left: 30 + Math.random() * 40,
          dx: (Math.random() - 0.5) * 600,
          rot: Math.random() * 720,
          delay: Math.random() * 0.25,
          color: COLORS[i % COLORS.length],
          size: 6 + Math.random() * 6,
        })),
      );
    }, 0);
    const end = setTimeout(() => setPieces([]), 2600);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [fireKey]);
  if (!pieces.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute -top-4 rounded-[2px]"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 0.45,
              background: p.color,
              animation: `confetti-fall 2.2s cubic-bezier(.2,.6,.4,1) ${p.delay}s forwards`,
              "--dx": `${p.dx}px`,
              "--rot": `${p.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
