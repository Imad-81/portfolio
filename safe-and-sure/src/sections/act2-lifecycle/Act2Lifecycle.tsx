"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useShell } from "@/src/components/shell/ClientShell";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { COMPANY_LIFECYCLE } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const Act2JellyCanvas = dynamic(() => import("./Act2JellyCanvas"), {
  ssr: false,
});

export function Act2Lifecycle() {
  const { lenisVelocityRef, lenisScrollRef } = useShell();
  const sectionRef = useRef<HTMLElement | null>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [jellyReady, setJellyReady] = useState(false);

  useEffect(() => {
    if (!sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-act2-headline-line]",
        { yPercent: 135, rotateZ: 1.0 },
        {
          yPercent: 0,
          rotateZ: 0,
          duration: 1.05,
          stagger: 0.1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: "[data-act2-header]",
            start: "top 80%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        "[data-act2-header-item]",
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.09,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-act2-header]",
            start: "top 76%",
            once: true,
          },
        }
      );

      const rows = gsap.utils.toArray<HTMLElement>("[data-lifecycle-row]");
      rows.forEach((row) => {
        const side = row.dataset.side === "left" ? 1 : -1;
        const titleLine = row.querySelectorAll("[data-stage-title]");
        const copyItems = row.querySelectorAll("[data-stage-copy]");

        gsap.fromTo(
          titleLine,
          { yPercent: 135, rotateZ: 1.2 },
          {
            yPercent: 0,
            rotateZ: 0,
            duration: 0.95,
            ease: "power4.out",
            scrollTrigger: {
              trigger: row,
              start: "top 78%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          copyItems,
          { x: side * 28, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: row,
              start: "top 76%",
              once: true,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="act2-lifecycle"
      ref={sectionRef}
      aria-label="Company overview and 5-stage engineering lifecycle"
      className="relative bg-transparent py-28 sm:py-36 lg:py-44"
    >
      <Act2JellyCanvas
        sectionRef={sectionRef}
        slotRefs={slotRefs}
        lenisVelocityRef={lenisVelocityRef}
        lenisScrollRef={lenisScrollRef}
        onReady={() => setJellyReady(true)}
      />

      {/* Company Overview Header */}
      <div
        data-act2-header
        data-scroll-checkpoint="center"
        className="ss-grid relative z-[20] gap-y-10 pb-24 sm:pb-32"
      >
        <div className="col-span-4 sm:col-span-6 lg:col-span-8">
          <p
            data-act2-header-item
            className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#8FE33C] opacity-0"
          >
            {COMPANY_LIFECYCLE.eyebrow}
          </p>

          <h2
            className="mt-4 font-semibold tracking-[-0.035em] text-[#F5F5F7]"
            style={{
              fontSize: "var(--t-statement)",
              lineHeight: 1.06,
              marginLeft: "-0.025em",
            }}
          >
            <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
              <span data-act2-headline-line className="block will-change-transform">
                Fourteen years behind
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
              <span data-act2-headline-line className="block will-change-transform">
                plants that never stop.
              </span>
            </span>
          </h2>

          <p
            data-act2-header-item
            className="mt-6 max-w-[52ch] text-[17px] leading-[1.55] text-[#A3AAA7] opacity-0 sm:text-[18px]"
          >
            {COMPANY_LIFECYCLE.lead}
          </p>
        </div>

        <div className="col-span-4 flex flex-col justify-end sm:col-span-6 lg:col-span-4">
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 lg:grid-cols-1 lg:gap-6">
            {COMPANY_LIFECYCLE.metrics.map((m) => (
              <div key={m.label} data-act2-header-item className="opacity-0">
                <div
                  className="tnum font-semibold tracking-[-0.035em] text-[#F5F5F7]"
                  style={{ fontSize: "var(--t-h2)", lineHeight: 0.96 }}
                >
                  {m.value}
                </div>
                <p className="mt-1.5 text-[14px] leading-[1.4] text-[#86868B]">
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5 Alternating Subtle Jelly-Fluid Lifecycle Stages */}
      <div className="relative z-[18] space-y-28 sm:space-y-36 lg:space-y-44">
        {COMPANY_LIFECYCLE.stages.map((stage, idx) => {
          const isLeft = stage.side === "left";

          return (
            <article
              key={stage.step}
              data-lifecycle-row
              data-side={stage.side}
              data-scroll-checkpoint="center"
              className="ss-grid items-center gap-y-8"
            >
              <div
                className={`col-span-4 sm:col-span-6 lg:col-span-7 ${
                  isLeft ? "lg:order-1" : "lg:order-2"
                }`}
              >
                <div
                  ref={(node) => {
                    slotRefs.current[idx] = node;
                  }}
                  className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={stage.image}
                    alt={stage.caption}
                    loading="eager"
                    className={`h-full w-full object-cover transition-opacity duration-500 ${
                      jellyReady ? "pointer-events-none opacity-0" : "opacity-100"
                    }`}
                  />
                </div>
              </div>

              <div
                className={`relative z-[20] col-span-4 sm:col-span-6 lg:col-span-5 ${
                  isLeft ? "lg:order-2 lg:pl-10" : "lg:order-1 lg:pr-10"
                }`}
              >
                <div
                  data-stage-copy
                  className="flex items-center gap-3 text-[13px] font-medium uppercase tracking-[0.06em] opacity-0"
                >
                  <span className="tnum text-[#8FE33C]">{stage.step}</span>
                  <span className="text-[#86868B]">{stage.eyebrow}</span>
                </div>

                <h3
                  className="mt-3 font-semibold tracking-[-0.035em] text-[#F5F5F7]"
                  style={{
                    fontSize: "var(--t-h2)",
                    lineHeight: 0.98,
                    marginLeft: "-0.02em",
                  }}
                >
                  <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                    <span data-stage-title className="block will-change-transform">
                      {stage.title}
                    </span>
                  </span>
                </h3>

                <p
                  data-stage-copy
                  className="mt-4 max-w-[42ch] text-[16px] leading-[1.55] text-[#A3AAA7] opacity-0 sm:text-[17px]"
                >
                  {stage.summary}
                </p>

                <div
                  data-stage-copy
                  className="mt-6 flex flex-wrap gap-2 opacity-0"
                >
                  {stage.deliverables.map((item) => (
                    <span
                      key={item}
                      className="rounded-[2px] bg-[#161817]/90 px-3 py-1.5 text-[13px] font-medium text-[#F5F5F7]/85"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                <p
                  data-stage-copy
                  className="mt-5 text-[13px] text-[#5E6462] opacity-0"
                >
                  {stage.caption}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Act 2 Footer Handoff Cue */}
      <div
        data-scroll-checkpoint="end"
        className="ss-grid relative z-[20] mt-28 sm:mt-36"
      >
        <div className="col-span-full space-y-3">
          <RegistrationRow count={4} />
          <div className="flex items-center justify-between text-[13px] font-medium text-[#86868B]">
            <span className="text-[#8FE33C]">02  End of lifecycle</span>
            <span className="uppercase tracking-[0.04em] text-[#F5F5F7]/75">
              Next · Selected projects
            </span>
            <span>Hyderabad fabrication bay</span>
          </div>
        </div>
      </div>
    </section>
  );
}
