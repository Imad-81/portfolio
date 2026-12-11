"use client";

import { useEffect, useRef, useState } from "react";
import { crescent1, crescent2, markViewBox, sCore } from "@/src/components/brand/paths.generated";

/**
 * Act 0 · Rolling vertical-strip Inter odometer preloader with a center horizontal slit reveal
 * directly onto the live hero video. Skippable on click.
 */
export function Act0Preloader({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const [opening, setOpening] = useState(false);
  const [done, setDone] = useState(false);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishSequence = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setProgress(100);
    setOpening(true);
    window.setTimeout(() => {
      setDone(true);
      onCompleteRef.current();
    }, 820);
  };

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen =
      typeof sessionStorage !== "undefined" && sessionStorage.getItem("ssp-loaded-v2") === "1";

    if (reduced) {
      finishSequence();
      return;
    }

    const totalMs = seen ? 550 : 1550;
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / totalMs);
      const eased = 1 - Math.pow(1 - t, 3.2);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        try {
          sessionStorage.setItem("ssp-loaded-v2", "1");
        } catch {
          /* ignore */
        }
        window.setTimeout(finishSequence, 140);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (done) return null;

  const digits = String(progress).padStart(3, "0").split("");

  return (
    <div
      onClick={finishSequence}
      role="status"
      aria-label={`Loading ${progress}%`}
      className="fixed inset-0 z-[100] cursor-pointer select-none bg-[#000000] text-[#F5F5F7] transition-[clip-path,opacity] duration-700"
      style={{
        clipPath: opening ? "inset(50% 0 50% 0)" : "inset(0% 0 0% 0)",
        opacity: opening ? 0 : 1,
        transitionTimingFunction: "var(--ease-in-out-quint)",
      }}
    >
      <div className="px-5 py-5 sm:px-10 sm:py-7">
        <div className="inline-flex items-center gap-3">
          <svg viewBox={markViewBox} className="h-7 w-auto" aria-hidden="true">
            <path d={crescent1} fill="#F5F5F7" />
            <path d={crescent2} fill="#F5F5F7" />
            <path d={sCore} fill="#2DA308" />
          </svg>
          <span className="text-[15px] font-semibold tracking-[-0.02em]">
            Safe and Sure
          </span>
        </div>
      </div>

      <div className="absolute bottom-8 left-5 right-5 flex items-end justify-between sm:bottom-12 sm:left-10 sm:right-10">
        <div className="flex items-baseline gap-4">
          <div
            className="tnum flex font-semibold tracking-[-0.05em] text-[#F5F5F7]"
            style={{
              fontSize: "clamp(4.5rem, 11vw, 12.5rem)",
              lineHeight: 0.84,
              height: "0.84em",
              overflow: "hidden",
            }}
          >
            {digits.map((d, idx) => (
              <span
                key={idx}
                className="relative inline-block w-[0.64em] overflow-hidden"
                style={{ height: "0.84em" }}
              >
                <span
                  className="flex flex-col transition-transform duration-150"
                  style={{
                    transform: `translate3d(0, -${Number(d) * 10}%, 0)`,
                    transitionTimingFunction: "var(--ease-out-expo)",
                  }}
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span
                      key={n}
                      className="block text-center"
                      style={{ height: "0.84em", lineHeight: 0.84 }}
                    >
                      {n}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </div>
          <span className="text-[14px] font-medium text-[#86868B]">
            Loading
          </span>
        </div>

        <span className="hidden text-[13px] text-[#86868B] sm:inline">
          Click anywhere to enter
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#161817]">
        <div
          className="h-full bg-gradient-to-r from-[#144B03] via-[#2DA308] to-[#8FE33C] transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
