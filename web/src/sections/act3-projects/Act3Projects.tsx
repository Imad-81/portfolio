"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useShell } from "@/src/components/shell/ClientShell";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { PROJECTS_SHOWCASE } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const Act3DialJellyCanvas = dynamic(() => import("./Act3DialJellyCanvas"), {
  ssr: false,
});

const PAIRS = [0, 2, 4].map((startIdx) =>
  PROJECTS_SHOWCASE.items.slice(startIdx, startIdx + 2)
);

export function Act3Projects() {
  const { lenisVelocityRef, lenisScrollRef } = useShell();
  const sectionRef = useRef<HTMLElement | null>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hoveredIndexRef = useRef<number | null>(null);
  const [jellyReady, setJellyReady] = useState(false);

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

      gsap.fromTo(
        "[data-portfolio-group]",
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.06,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-act3-portfolio]",
            start: "top 82%",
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
      className="relative bg-transparent pt-36 pb-28 sm:pt-44 sm:pb-36 lg:pt-52 lg:pb-44"
    >
      <Act3DialJellyCanvas
        sectionRef={sectionRef}
        slotRefs={slotRefs}
        hoveredIndexRef={hoveredIndexRef}
        lenisVelocityRef={lenisVelocityRef}
        lenisScrollRef={lenisScrollRef}
        onReady={() => setJellyReady(true)}
      />

      {/* Section Header */}
      <div data-act3-header className="ss-grid relative z-[20] gap-y-10 pb-20 sm:pb-28">
        <div className="col-span-4 sm:col-span-6 lg:col-span-8">
          <p
            data-act3-header-item
            className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#1E7A04] opacity-0"
          >
            {PROJECTS_SHOWCASE.eyebrow}
          </p>

          <h2
            className="mt-4 font-semibold tracking-[-0.035em] text-[#0A0B0B]"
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
            className="mt-6 max-w-[52ch] text-[16px] leading-[1.6] text-[#3E4341] opacity-0 sm:text-[18px]"
          >
            {PROJECTS_SHOWCASE.lead}
          </p>
        </div>

        <div
          data-act3-header-item
          className="col-span-4 flex flex-col justify-end gap-2 opacity-0 sm:col-span-6 lg:col-span-4 lg:items-end"
        >
          <span className="tnum text-[13px] font-medium text-[#5A605E]">
            05 featured engineering systems
          </span>
        </div>

        <div className="col-span-full mt-4">
          <RegistrationRow count={4} light />
        </div>
      </div>

      {/* 3 Side-by-Side Horizontal Project Pairs with Subtle Counter-Rotating Dials + Jelly */}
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
                  <article key={project.id} className="group flex flex-col">
                    {/* Un-transformed DOM anchor tracked cleanly by WebGL Twin-Dial Director */}
                    <div
                      ref={(el) => {
                        slotRefs.current[idx] = el;
                      }}
                      onPointerEnter={() => {
                        hoveredIndexRef.current = idx;
                      }}
                      onPointerLeave={() => {
                        if (hoveredIndexRef.current === idx) {
                          hoveredIndexRef.current = null;
                        }
                      }}
                      className={`relative aspect-[16/10] w-full overflow-hidden rounded-[22px] ${
                        jellyReady
                          ? ""
                          : "border border-[#0A0B0B]/10 shadow-[0_18px_38px_-14px_rgba(10,14,12,0.16)]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={project.image}
                        alt={project.title}
                        className={`h-full w-full object-cover transition-opacity duration-500 ${
                          jellyReady ? "opacity-0" : "opacity-100"
                        }`}
                      />
                    </div>

                    {/* Subtle Description Locked to Its Rotating Dial Card */}
                    <div
                      data-project-caption={idx}
                      style={{ transformOrigin: "50% 0%" }}
                      className="mt-4 px-1 will-change-transform"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium">
                        <span className="tnum text-[#1E7A04]">{project.index}</span>
                        <span className="text-[#5A605E]">{project.meta}</span>
                      </div>

                      <h3 className="mt-1.5 text-[19px] font-semibold tracking-[-0.025em] text-[#0A0B0B] sm:text-[21px]">
                        {project.title}
                      </h3>

                      <p className="mt-1 max-w-[46ch] text-[14px] leading-[1.5] text-[#3E4341]">
                        {project.description}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {project.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-[2px] border border-[#0A0B0B]/10 bg-[#0A0B0B]/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#3E4341]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      {project.link && (
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1E7A04] underline decoration-[#1E7A04]/30 underline-offset-4 transition-colors hover:text-[#0A0B0B] hover:decoration-[#0A0B0B]"
                        >
                          <span>{project.linkLabel ?? "View repository"}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Commissioned Portfolio Directory by Category */}
      <div
        data-act3-portfolio
        className="ss-grid relative z-[20] mt-24 sm:mt-32 lg:mt-36"
      >
        <div className="col-span-full space-y-2.5">
          {PROJECTS_SHOWCASE.portfolio.map((group) => (
            <section
              key={group.category}
              data-portfolio-group
              aria-label={group.category}
              className="grid grid-cols-1 gap-x-[var(--gutter)] gap-y-3 rounded-[16px] bg-[#0A0B0B]/[0.04] px-6 py-6 opacity-0 sm:px-8 sm:py-7 lg:grid-cols-12"
            >
              <h4 className="text-[11px] font-medium uppercase tracking-[0.09em] text-[#5A605E] lg:col-span-3 lg:pt-[0.75em]">
                {group.category}
              </h4>
              <ul className="lg:col-span-9">
                {group.projects.map((project) => (
                  <li
                    key={project.name + project.site}
                    className="group relative flex items-baseline justify-between gap-5 py-2 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-left after:scale-x-0 after:bg-[linear-gradient(90deg,#8FE33C_0%,#2DA308_55%,#144B03_100%)] after:transition-transform after:duration-700 after:ease-[var(--ease-signal)] hover:after:scale-x-100"
                  >
                    <span
                      className="text-[clamp(1.25rem,1rem+0.9vw,2rem)] font-medium leading-[1.2] tracking-[-0.02em] text-[#0A0B0B] transition-transform duration-300 group-hover:translate-x-[6px]"
                      style={{ transitionTimingFunction: "var(--ease-out-expo)" }}
                    >
                      {project.name}
                    </span>
                    <span className="whitespace-nowrap text-[13px] font-normal text-[#5A605E] sm:text-[14px]">
                      {project.site}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      {/* Act 3 Footer Handoff Cue */}
      <div className="ss-grid relative z-[20] mt-28 sm:mt-36">
        <div className="col-span-full space-y-3">
          <RegistrationRow count={4} light />
          <div className="flex items-center justify-between text-[13px] font-medium text-[#5A605E]">
            <span className="text-[#1E7A04]">03  End of selected work</span>
            <span className="uppercase tracking-[0.04em] text-[#0A0B0B]/80">
              Next · Systems depth
            </span>
            <span>github.com/Imad-81</span>
          </div>
        </div>
      </div>
    </section>
  );
}
