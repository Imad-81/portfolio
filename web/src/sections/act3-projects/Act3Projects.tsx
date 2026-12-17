"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { PROJECTS_SHOWCASE } from "@/src/content/site-data";
import { LusionProjectCard } from "./LusionProjectCard";

gsap.registerPlugin(ScrollTrigger);

const PAIRS = [0, 2, 4].map((startIdx) =>
  PROJECTS_SHOWCASE.items.slice(startIdx, startIdx + 2)
);

export function Act3Projects() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-act3-headline-line]",
        { yPercent: 135, rotateZ: 1.0 },
        {
          yPercent: 0,
          rotateZ: 0,
          duration: 1.05,
          stagger: 0.1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: "[data-act3-header]",
            start: "top 80%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        "[data-act3-header-item]",
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.09,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-act3-header]",
            start: "top 76%",
            once: true,
          },
        }
      );

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="act3-projects"
      ref={sectionRef}
      aria-label="Selected engineering projects"
      className="relative bg-[#FFFFFF] pt-36 pb-28 sm:pt-44 sm:pb-36 lg:pt-52 lg:pb-44"
    >
      {/* Top & bottom dynamic curved paper waves locked natively to document flow */}
      <div
        aria-hidden="true"
        data-arch="b3-top"
        style={{ transformOrigin: "50% 100%", transform: "scale3d(1, 0.3, 1)" }}
        className="pointer-events-none absolute inset-x-0 bottom-full -mb-px h-24 overflow-hidden will-change-transform sm:h-36"
      >
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="h-full w-full">
          <path fill="#FFFFFF" d="M 0 100 Q 500 -100 1000 100 L 1000 102 L 0 102 Z" />
        </svg>
      </div>

      {/* Section Header */}
      <div data-act3-header className="ss-grid relative z-[20] gap-y-10 pb-20 sm:pb-28">
        <div className="col-span-4 sm:col-span-6 lg:col-span-8">
          <p
            data-act3-header-item
            className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#525252] opacity-0"
          >
            {PROJECTS_SHOWCASE.eyebrow}
          </p>

          <h2
            className="mt-4 font-semibold tracking-[-0.035em] text-[#0A0A0A]"
            style={{
              fontSize: "var(--t-statement)",
              lineHeight: 1.06,
              marginLeft: "-0.025em",
            }}
          >
            {PROJECTS_SHOWCASE.headlineLines.map((line) => (
              <span key={line} className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                <span data-act3-headline-line className="block will-change-transform">
                  {line}
                </span>
              </span>
            ))}
          </h2>

          <p
            data-act3-header-item
            className="mt-6 max-w-[52ch] text-[16px] leading-[1.6] text-[#525252] opacity-0 sm:text-[18px]"
          >
            {PROJECTS_SHOWCASE.lead}
          </p>
        </div>

        <div
          data-act3-header-item
          className="col-span-4 flex flex-col justify-end gap-2 opacity-0 sm:col-span-6 lg:col-span-4 lg:items-end"
        >
          <span className="tnum text-[13px] font-medium text-[#737373]">
            06 featured engineering systems
          </span>
        </div>

        <div className="col-span-full mt-4">
          <RegistrationRow count={4} light />
        </div>
      </div>

      {/* 3 Side-by-Side Horizontal Project Pairs */}
      <div className="space-y-24 sm:space-y-32 lg:space-y-40">
        {PAIRS.map((pair, pairIdx) => (
          <div
            key={pairIdx}
            data-project-pair
            className="ss-grid relative z-[20]"
          >
            <div className="col-span-full grid grid-cols-1 gap-x-10 gap-y-20 md:grid-cols-2 lg:gap-x-16 xl:gap-x-24">
              {pair.map((project, colIdx) => {
                const idx = pairIdx * 2 + colIdx;
                return (
                  <LusionProjectCard
                    key={project.id}
                    project={project}
                    index={idx}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Act 3 Footer Handoff Cue */}
      <div className="ss-grid relative z-[20] mt-28 sm:mt-36">
        <div className="col-span-full space-y-3">
          <RegistrationRow count={4} light />
          <div className="flex items-center justify-between text-[13px] font-medium text-[#737373]">
            <span className="text-[#0A0A0A]">03  End of selected work</span>
            <span className="uppercase tracking-[0.04em] text-[#525252]">
              Next · Stack &amp; capabilities
            </span>
            <span>github.com/Imad-81</span>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        data-arch="b3-bot"
        style={{ transformOrigin: "50% 0%", transform: "scale3d(1, 0.3, 1)" }}
        className="pointer-events-none absolute inset-x-0 top-full z-[5] -mt-px h-24 overflow-hidden will-change-transform sm:h-36"
      >
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="h-full w-full">
          <path fill="#FFFFFF" d="M 0 -2 L 1000 -2 L 1000 100 Q 500 -100 0 100 Z" />
        </svg>
      </div>
    </section>
  );
}
