"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ProjectShowcaseItem } from "@/src/content/site-data";

const BASE_SCALE = 1.035;
const HOVER_SCALE = 1.075;
const LETTER_PER_SECOND = 40;
const MAX_RAND_LETTER_COUNT = 5;
const TEXT_STAGGER = 20;
const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789•/+-";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function expoOut(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(2, -10 * t);
}

function expoInOut(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t < 0.5
    ? 0.5 * Math.pow(2, 20 * t - 10)
    : 1 - 0.5 * Math.pow(2, -20 * t + 10);
}

export function LusionProjectCard({
  project,
  index,
}: {
  project: ProjectShowcaseItem;
  index: number;
}) {
  const cardRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const tagsRef = useRef<HTMLParagraphElement | null>(null);
  const reelRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const wakeRef = useRef<() => void>(() => {});
  const chars = Array.from(project.title);

  const stateRef = useRef({
    rect: null as DOMRect | null,
    scale: BASE_SCALE,
    targetScale: BASE_SCALE,
    tx: 0,
    ty: 0,
    targetTx: 0,
    targetTy: 0,
    showTime: 0,
    line1Time: 0,
    line2Time: 0,
    inView: false,
    appearDone: false,
    line1Done: false,
    line2Done: false,
    lastScrambleKey: "",
    raf: 0,
    prev: 0,
    fine: false,
    reduced: false,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.fine = window.matchMedia("(pointer: fine)").matches;
    s.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tagsText = project.tags;
    const side = (index % 2) - 0.5;
    const totalChars = chars.length;

    const applySettledState = () => {
      s.showTime = 2.0;
      s.line1Time = tagsText.length / LETTER_PER_SECOND + 1;
      s.line2Time = 1.2;
      s.appearDone = true;
      s.line1Done = true;
      s.line2Done = true;

      if (frameRef.current) frameRef.current.style.transform = "";
      if (mediaRef.current) {
        mediaRef.current.style.clipPath = "";
        mediaRef.current.style.opacity = "1";
      }
      if (imgRef.current) {
        imgRef.current.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 0) scale(${s.scale.toFixed(4)})`;
      }
      if (tagsRef.current) {
        tagsRef.current.textContent = tagsText;
      }
      for (let i = 0; i < totalChars; i++) {
        const reel = reelRefs.current[i];
        if (reel) reel.style.transform = "translate3d(0, 0, 0)";
      }
    };

    const applyPreAppearState = () => {
      s.showTime = 0;
      s.line1Time = 0;
      s.line2Time = 0;
      s.appearDone = false;
      s.line1Done = false;
      s.line2Done = false;
      s.lastScrambleKey = "";

      const vw = window.innerWidth || 1440;
      const isDesktop = vw >= 768;
      const radiusPx = vw >= 640 ? 20 : 15;

      if (frameRef.current) {
        if (isDesktop) {
          const x = side * (-vw * 0.1);
          const rotDeg = side * (0.1 * (180 / Math.PI));
          frameRef.current.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) rotate(${rotDeg.toFixed(3)}deg)`;
        } else {
          frameRef.current.style.transform = "";
        }
      }
      if (mediaRef.current) {
        mediaRef.current.style.clipPath = `inset(15% round ${radiusPx}px)`;
        mediaRef.current.style.opacity = "0";
      }
      if (imgRef.current) {
        imgRef.current.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 0) scale(${(s.scale * 1.285).toFixed(4)})`;
      }
      if (tagsRef.current) {
        tagsRef.current.textContent = "";
      }
      for (let i = 0; i < totalChars; i++) {
        const reel = reelRefs.current[i];
        if (reel) reel.style.transform = "translate3d(0, -400%, 0)";
      }
    };

    const wake = () => {
      if (s.reduced || s.raf !== 0) return;
      s.prev = performance.now();

      const loop = (now: number) => {
        const dt = Math.min((now - s.prev) / 1000, 0.05);
        s.prev = now;

        // 1. Damped hover zoom + cursor parallax
        const factor = 1 - Math.exp(-9 * dt);
        s.scale += (s.targetScale - s.scale) * factor;
        s.tx += (s.targetTx - s.tx) * factor;
        s.ty += (s.targetTy - s.ty) * factor;

        const hoverSettled =
          Math.abs(s.targetScale - s.scale) < 0.0005 &&
          Math.abs(s.targetTx - s.tx) < 0.05 &&
          Math.abs(s.targetTy - s.ty) < 0.05;

        if (hoverSettled) {
          s.scale = s.targetScale;
          s.tx = s.targetTx;
          s.ty = s.targetTy;
        }

        // 2. Lusion 4-part appearing choreography while card is in viewport
        let appearZoom = 1;
        if (s.inView && !s.appearDone) {
          s.showTime += dt;
          s.line1Time += dt;
          s.line2Time += dt * 0.8;

          const vw = window.innerWidth || 1440;
          const isDesktop = vw >= 768;
          const radiusPx = vw >= 640 ? 20 : 15;

          // A. Card frame swing-in + counter-tilt (0 -> 2.0s)
          const cRatio = clamp(s.showTime / 2.0, 0, 1);
          const C = expoOut(cRatio);
          if (frameRef.current) {
            if (C >= 0.999 || !isDesktop) {
              frameRef.current.style.transform = "";
            } else {
              const x = (1 - C) * side * (-vw * 0.1);
              const rotDeg = (1 - C) * side * (0.1 * (180 / Math.PI));
              frameRef.current.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) rotate(${rotDeg.toFixed(3)}deg)`;
            }
          }

          // B. Rounded-mask expansion + inner image counter-zoom (0 -> 1.5s)
          const bRatio = clamp(s.showTime / 1.5, 0, 1);
          const b = expoOut(bRatio);
          appearZoom = 1 + (1 - b) * 0.285;
          if (mediaRef.current) {
            if (b >= 0.999) {
              mediaRef.current.style.clipPath = "";
              mediaRef.current.style.opacity = "1";
            } else {
              mediaRef.current.style.clipPath = `inset(${((1 - b) * 15).toFixed(2)}% round ${radiusPx}px)`;
              mediaRef.current.style.opacity = Math.min(1, b * 4).toFixed(3);
            }
          }

          // C. Line 1 tags 40-char/s decode reveal
          if (!s.line1Done && tagsRef.current) {
            const settledCount = clamp(
              Math.floor(LETTER_PER_SECOND * s.line1Time) - MAX_RAND_LETTER_COUNT,
              0,
              tagsText.length
            );
            const visibleCount = clamp(
              Math.floor(LETTER_PER_SECOND * s.line1Time),
              0,
              tagsText.length
            );

            if (settledCount >= tagsText.length) {
              tagsRef.current.textContent = tagsText;
              s.line1Done = true;
            } else {
              const scrambleTick = Math.floor(s.line1Time * 28);
              const key = `${settledCount}:${visibleCount}:${scrambleTick}`;
              if (key !== s.lastScrambleKey) {
                s.lastScrambleKey = key;
                let out = tagsText.slice(0, settledCount);
                for (let k = settledCount; k < visibleCount; k++) {
                  if (tagsText[k] === " ") {
                    out += " ";
                  } else {
                    const glyphIdx = Math.floor(Math.random() * SCRAMBLE_GLYPHS.length);
                    out += SCRAMBLE_GLYPHS[glyphIdx];
                  }
                }
                tagsRef.current.textContent = out;
              }
            }
          }

          // D. Line 2 title 4-copy vertical slot-reel roll (cosine arch stagger)
          if (!s.line2Done) {
            let allReelsDone = true;
            for (let i = 0; i < totalChars; i++) {
              const reel = reelRefs.current[i];
              if (!reel) continue;
              const p =
                totalChars > 1
                  ? Math.PI * 0.5 + (i / (totalChars - 1)) * Math.PI
                  : Math.PI;
              const g = clamp(s.line2Time - Math.cos(p) / TEXT_STAGGER, 0, 1);
              const v = (1 - expoInOut(g)) * 400;
              if (v <= 0.05) {
                reel.style.transform = "translate3d(0, 0, 0)";
              } else {
                reel.style.transform = `translate3d(0, -${v.toFixed(2)}%, 0)`;
                allReelsDone = false;
              }
            }
            if (allReelsDone && s.line2Time >= 1.06) {
              s.line2Done = true;
            }
          }

          if (cRatio >= 1 && bRatio >= 1 && s.line1Done && s.line2Done) {
            s.appearDone = true;
          }
        }

        const img = imgRef.current;
        if (img) {
          const totalScale = s.scale * appearZoom;
          img.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 0) scale(${totalScale.toFixed(4)})`;
        }

        const isAppearing = s.inView && !s.appearDone;
        if (!isAppearing && hoverSettled) {
          s.raf = 0;
        } else {
          s.raf = requestAnimationFrame(loop);
        }
      };

      s.raf = requestAnimationFrame(loop);
    };

    wakeRef.current = wake;

    if (s.reduced) {
      applySettledState();
      return;
    }

    applyPreAppearState();

    const card = cardRef.current;
    if (!card) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!s.inView) {
            s.inView = true;
            wake();
          }
        } else if (s.inView) {
          s.inView = false;
          applyPreAppearState();
        }
      },
      { threshold: 0.02 }
    );
    obs.observe(card);

    return () => {
      obs.disconnect();
      if (s.raf !== 0) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, project.tags, project.title]);

  const handlePointerEnter = () => {
    const s = stateRef.current;
    if (!s.fine || s.reduced) return;
    s.rect = mediaRef.current?.getBoundingClientRect() ?? null;
    s.targetScale = HOVER_SCALE;
    wakeRef.current();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (!s.fine || s.reduced) return;
    if (!s.rect && mediaRef.current) {
      s.rect = mediaRef.current.getBoundingClientRect();
    }
    const r = s.rect;
    if (!r || r.width < 1 || r.height < 1) return;

    const normX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const normY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    s.targetTx = Math.max(-10, Math.min(10, -normX * 10));
    s.targetTy = Math.max(-7, Math.min(7, -normY * 7));
    s.targetScale = HOVER_SCALE;
    wakeRef.current();
  };

  const handlePointerLeave = () => {
    const s = stateRef.current;
    s.rect = null;
    s.targetScale = BASE_SCALE;
    s.targetTx = 0;
    s.targetTy = 0;
    wakeRef.current();
  };

  const openProjectLink = () => {
    if (!project.link) return;
    window.open(project.link, "_blank", "noopener,noreferrer");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (!project.link) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openProjectLink();
    }
  };

  return (
    <article
      ref={cardRef}
      data-project-card
      role={project.link ? "link" : undefined}
      tabIndex={0}
      onClick={openProjectLink}
      onKeyDown={handleKeyDown}
      className="lusion-card group flex cursor-pointer flex-col outline-none"
    >
      <div ref={frameRef} className="will-change-transform">
        <div
          ref={mediaRef}
          data-project-media
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="relative aspect-[100/65] w-full overflow-hidden rounded-[15px] bg-[#0A0A0A]/[0.05] will-change-[clip-path,opacity] sm:rounded-[20px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={project.image}
            alt={project.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover will-change-transform"
            style={{ transform: `scale(${BASE_SCALE})` }}
          />
        </div>
      </div>

      <div className="w-full">
        <p
          ref={tagsRef}
          data-project-tags
          aria-label={project.tags}
          className="mt-5 mb-2 min-h-[1.45em] text-[12px] font-medium uppercase tracking-[0.045em] text-[#525252] sm:text-[13px]"
        >
          {project.tags}
        </p>

        <div
          className="-ml-[0.04em] h-[1.32em] overflow-hidden -mb-[0.14em]"
          style={{ fontSize: "clamp(1.15rem, 0.85rem + 1.15vw, 2.05rem)" }}
        >
          <div
            data-project-title
            className="relative flex items-start text-[#0A0A0A]"
            style={{
              fontSize: "1em",
              lineHeight: 1.18,
            }}
          >
            <ArrowRight
              aria-hidden="true"
              className="lusion-card__arrow pointer-events-none absolute left-0 top-[0.20em] h-[0.78em] w-[0.78em] stroke-[2] text-[#0A0A0A]"
            />
            <h3
              aria-label={project.title}
              className="flex font-medium tracking-[-0.025em]"
            >
              {chars.map((ch, i) => {
                const glyph = ch === " " ? "\u00A0" : ch;
                return (
                  <span
                    key={i}
                    aria-hidden="true"
                    className="lusion-card__char"
                    style={
                      {
                        "--char-i": i,
                        "--char-rev": chars.length - 1 - i,
                      } as React.CSSProperties
                    }
                  >
                    <span
                      ref={(el) => {
                        reelRefs.current[i] = el;
                      }}
                      className="inline-flex h-[1.32em] flex-col align-top will-change-transform"
                    >
                      <span className="h-[1.32em] shrink-0 leading-[1.18]">{glyph}</span>
                      <span className="h-[1.32em] shrink-0 leading-[1.18]">{glyph}</span>
                      <span className="h-[1.32em] shrink-0 leading-[1.18]">{glyph}</span>
                      <span className="h-[1.32em] shrink-0 leading-[1.18]">{glyph}</span>
                    </span>
                  </span>
                );
              })}
            </h3>
          </div>
        </div>
      </div>
    </article>
  );
}
