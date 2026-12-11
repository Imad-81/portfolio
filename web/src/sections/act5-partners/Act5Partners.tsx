"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { useShell } from "@/src/components/shell/ClientShell";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { PARTNERS_DATA } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const BASE_SPEEDS = [-38, 32, -34] as const;

export function Act5Partners() {
  const { lenisVelocityRef } = useShell();
  const sectionRef = useRef<HTMLElement | null>(null);
  const hoveredStripRef = useRef<number | null>(null);

  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-act5-headline-line]",
        { yPercent: 135, rotateZ: 1.0 },
        {
          yPercent: 0,
          rotateZ: 0,
          duration: 1.0,
          stagger: 0.1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: "[data-act5-header]",
            start: "top 80%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        "[data-act5-stagger]",
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-act5-header]",
            start: "top 76%",
            once: true,
          },
        }
      );
    }, sec);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return () => ctx.revert();
    }

    const tracks = Array.from(sec.querySelectorAll<HTMLElement>("[data-logo-track]"));
    const halfWidths = tracks.map((t) => t.scrollWidth * 0.5);
    const measureWidths = () => {
      for (let i = 0; i < tracks.length; i++) {
        halfWidths[i] = tracks[i].scrollWidth * 0.5;
      }
    };
    const ro = new ResizeObserver(measureWidths);
    ro.observe(sec);
    const offsets = [0, 0, 0];
    const hoverFactors = [1, 1, 1];
    let smoothScrollVel = 0;
    let inView = false;
    let raf = 0;
    let prevTime = performance.now();

    const tick = (now: number) => {
      if (!inView) {
        raf = 0;
        return;
      }

      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      const rawVel = Math.max(-45, Math.min(45, lenisVelocityRef.current ?? 0));
      smoothScrollVel += (rawVel - smoothScrollVel) * (1 - Math.exp(-8 * dt));

      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        const halfWidth = halfWidths[i];
        if (halfWidth <= 0) continue;

        const targetHover = hoveredStripRef.current === i ? 0.22 : 1.0;
        hoverFactors[i] += (targetHover - hoverFactors[i]) * (1 - Math.exp(-8 * dt));

        const dirSign = BASE_SPEEDS[i] < 0 ? -1 : 1;
        const speed =
          (BASE_SPEEDS[i] + dirSign * Math.abs(smoothScrollVel) * 3.2) * hoverFactors[i];

        offsets[i] += speed * dt;
        while (offsets[i] >= 0) offsets[i] -= halfWidth;
        while (offsets[i] < -halfWidth) offsets[i] += halfWidth;

        track.style.transform = `translate3d(${offsets[i].toFixed(2)}px, 0, 0)`;
      }

      raf = requestAnimationFrame(tick);
    };

    const obs = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !raf) {
          prevTime = performance.now();
          raf = requestAnimationFrame(tick);
        }
      },
      { rootMargin: "200px 0px" }
    );
    obs.observe(sec);

    return () => {
      ro.disconnect();
      obs.disconnect();
      if (raf) cancelAnimationFrame(raf);
      ctx.revert();
    };
  }, [lenisVelocityRef]);

  return (
    <section
      id="act5-partners"
      ref={sectionRef}
      aria-label="Core stack and engineering capabilities"
      className="relative bg-transparent pt-24 pb-24 sm:pt-32 sm:pb-32 lg:pt-36 lg:pb-36"
    >
      {/* Header */}
      <div data-act5-header className="ss-grid relative z-[20] gap-y-10 pb-16 sm:pb-24">
        <div className="col-span-4 sm:col-span-6 lg:col-span-8">
          <p
            data-act5-stagger
            className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#A3A3A3] opacity-0"
          >
            {PARTNERS_DATA.eyebrow}
          </p>

          <h2
            className="mt-4 font-semibold tracking-[-0.035em] text-[#FFFFFF]"
            style={{
              fontSize: "var(--t-statement)",
              lineHeight: 1.06,
              marginLeft: "-0.025em",
            }}
          >
            {PARTNERS_DATA.headlineLines.map((line) => (
              <span key={line} className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                <span data-act5-headline-line className="block will-change-transform">
                  {line}
                </span>
              </span>
            ))}
          </h2>

          <p
            data-act5-stagger
            className="mt-6 max-w-[54ch] text-[16px] leading-[1.6] text-[#A3A3A3] opacity-0 sm:text-[18px]"
          >
            {PARTNERS_DATA.lead}
          </p>
        </div>

        <div
          data-act5-stagger
          className="col-span-4 flex flex-col justify-end gap-2 opacity-0 sm:col-span-6 lg:col-span-4 lg:items-end"
        >
          <span className="tnum text-[13px] font-medium text-[#737373]">
            21 core technologies &amp; runtimes
          </span>
        </div>

        <div className="col-span-full mt-4">
          <RegistrationRow count={4} />
        </div>
      </div>

      {/* 3 Horizontal Kinetic Logo Strips with Soft Edge Vignette */}
      <div
        className="relative z-[20] space-y-4 overflow-hidden py-4 [contain:layout_style_paint] sm:space-y-5"
        style={{
          maskImage:
            "linear-gradient(90deg, transparent 0%, #000 9%, #000 91%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(90deg, transparent 0%, #000 9%, #000 91%, transparent 100%)",
        }}
      >
        {PARTNERS_DATA.strips.map((strip, stripIdx) => (
          <div
            key={stripIdx}
            onMouseEnter={() => {
              hoveredStripRef.current = stripIdx;
            }}
            onMouseLeave={() => {
              if (hoveredStripRef.current === stripIdx) {
                hoveredStripRef.current = null;
              }
            }}
            className="overflow-hidden"
          >
            <div
              data-logo-track
              className="flex w-max items-center will-change-transform"
            >
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  aria-hidden={dup === 1 || undefined}
                  className="flex shrink-0 items-center gap-4 pr-4 sm:gap-5 sm:pr-5"
                >
                  {strip.map((item) => (
                    <div
                      key={`${dup}-${item.name}`}
                      className="group flex h-[84px] w-[200px] shrink-0 flex-col justify-center rounded-[12px] border border-[#FFFFFF]/[0.12] bg-[#0B0B0B]/95 px-6 transition-[border-color,background-color] duration-300 hover:border-[#FFFFFF]/45 hover:bg-[#161616] sm:h-[96px] sm:w-[232px]"
                    >
                      <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                        {item.category}
                      </span>
                      <span className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-[#FFFFFF] transition-transform duration-300 group-hover:translate-x-1 sm:text-[18px]">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Handoff Cue */}
      <div className="ss-grid relative z-[20] mt-24 sm:mt-32">
        <div className="col-span-full space-y-3">
          <RegistrationRow count={4} />
          <div className="flex items-center justify-between text-[13px] font-medium text-[#737373]">
            <span className="text-[#FFFFFF]">04  End of stack</span>
            <span className="uppercase tracking-[0.04em] text-[#A3A3A3]">
              Next · Get in touch
            </span>
            <span>Built in Hyderabad</span>
          </div>
        </div>
      </div>
    </section>
  );
}
