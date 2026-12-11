"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  crescent1,
  crescent2,
  markViewBox,
  sCore,
} from "@/src/components/brand/paths.generated";
import { useShell } from "@/src/components/shell/ClientShell";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { COMPANY_INFO } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const FOOTER_NAV = [
  { index: "01", label: "Overview", href: "#act1-hero" },
  { index: "02", label: "Company & lifecycle", href: "#act2-lifecycle" },
  { index: "03", label: "Selected projects", href: "#act3-projects" },
  { index: "04", label: "Inside the plant", href: "#act4-depth" },
  { index: "05", label: "Partners & clients", href: "#act5-partners" },
] as const;

export function Act6Footer() {
  const { openContact, scrollToTarget } = useShell();
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-act6-headline-line]",
        { yPercent: 135, rotateZ: 1.0 },
        {
          yPercent: 0,
          rotateZ: 0,
          duration: 1.0,
          stagger: 0.1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: sec,
            start: "top 75%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        "[data-act6-stagger]",
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sec,
            start: "top 72%",
            once: true,
          },
        }
      );
    }, sec);

    return () => ctx.revert();
  }, []);

  return (
    <footer
      id="act6-footer"
      ref={sectionRef}
      aria-label="Contact and company footer"
      className="relative flex min-h-[100svh] flex-col justify-between bg-transparent pt-16 pb-5 sm:pt-20 sm:pb-6 lg:pt-16 lg:pb-6"
    >
      {/* Top Monumental Call to Action */}
      <div className="ss-grid relative z-[20] items-end gap-y-8">
        <div className="col-span-4 sm:col-span-6 lg:col-span-8">
          <p
            data-act6-stagger
            className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#1E7A04] opacity-0"
          >
            05  Start a project
          </p>

          <h2
            className="mt-3 font-semibold tracking-[-0.038em] text-[#0A0B0B]"
            style={{
              fontSize: "clamp(2.1rem, 3.8vw, 4.25rem)",
              lineHeight: 0.96,
              marginLeft: "-0.03em",
            }}
          >
            <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
              <span data-act6-headline-line className="block will-change-transform">
                Ready when
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
              <span data-act6-headline-line className="block will-change-transform">
                your plant is.
              </span>
            </span>
          </h2>

          <div
            data-act6-stagger
            className="mt-5 flex flex-wrap items-center gap-5 opacity-0 sm:gap-7"
          >
            <button
              type="button"
              data-magnetic
              onClick={openContact}
              className="ss-btn ss-btn--dark"
            >
              <span className="ss-btn__dot" />
              <span className="ss-btn__label">Start a project</span>
              <ArrowRight className="ss-btn__arrow h-4 w-4" />
            </button>

            <a
              href={COMPANY_INFO.emailHref}
              className="text-[15px] font-medium text-[#0A0B0B]/80 underline decoration-[#0A0B0B]/20 underline-offset-4 transition-colors hover:text-[#1E7A04] hover:decoration-[#1E7A04]"
            >
              {COMPANY_INFO.email}
            </a>
          </div>
        </div>

        <div
          data-act6-stagger
          className="col-span-4 flex flex-col justify-end opacity-0 sm:col-span-6 lg:col-span-4 lg:items-end"
        >
          <button
            type="button"
            data-magnetic
            onClick={() => scrollToTarget("#act1-hero")}
            className="inline-flex items-center gap-2.5 rounded-[2px] border border-[#0A0B0B]/15 bg-[#FFFFFF]/70 px-4 py-2.5 text-[13px] font-medium text-[#0A0B0B] transition-colors hover:border-[#0A0B0B]/40 hover:bg-[#FFFFFF]"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5 text-[#1E7A04]" />
          </button>
        </div>
      </div>

      {/* Middle 3-Column Utility Grid */}
      <div className="ss-grid relative z-[20] mt-5 gap-y-5 sm:mt-6">
        <div className="col-span-full">
          <RegistrationRow count={4} light />
        </div>

        {/* Column 1: Index */}
        <div data-act6-stagger className="col-span-4 opacity-0 sm:col-span-3 lg:col-span-3">
          <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#5A605E]">
            Index
          </p>
          <ul className="mt-3 space-y-1.5">
            {FOOTER_NAV.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTarget(item.href);
                  }}
                  className="inline-flex items-baseline gap-3 text-[16px] font-medium tracking-[-0.015em] text-[#0A0B0B] transition-colors hover:text-[#1E7A04]"
                >
                  <span className="tnum text-[13px] text-[#5A605E]">{item.index}</span>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 2: Engineering Desk */}
        <div data-act6-stagger className="col-span-4 opacity-0 sm:col-span-3 lg:col-span-3">
          <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#5A605E]">
            Engineering desk
          </p>
          <div className="mt-3 space-y-2">
            <a
              href={COMPANY_INFO.phoneHref}
              className="tnum block text-[18px] font-semibold tracking-[-0.02em] text-[#0A0B0B] transition-colors hover:text-[#1E7A04]"
            >
              {COMPANY_INFO.phone}
            </a>
            <a
              href={COMPANY_INFO.emailHref}
              className="block break-words text-[14px] text-[#3E4341] transition-colors hover:text-[#1E7A04]"
            >
              {COMPANY_INFO.email}
            </a>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-[14px] font-medium text-[#0A0B0B]">
              <a
                href={COMPANY_INFO.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 transition-colors hover:text-[#1E7A04]"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#5A605E]" />
              </a>
              <a
                href={COMPANY_INFO.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 transition-colors hover:text-[#1E7A04]"
              >
                <span>Instagram</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#5A605E]" />
              </a>
            </div>
          </div>
        </div>

        {/* Column 3: Hyderabad Facility — Side-by-Side Info & Squarish Mini-Map */}
        <div
          data-act6-stagger
          className="col-span-4 flex flex-col gap-5 opacity-0 sm:col-span-6 sm:flex-row sm:items-stretch sm:justify-between lg:col-span-6 lg:gap-6"
        >
          <div className="flex min-w-0 flex-col justify-between">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#5A605E]">
                Hyderabad facility
              </p>
              <p className="mt-3 max-w-[30ch] text-[14.5px] leading-[1.55] text-[#3E4341]">
                {COMPANY_INFO.address}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2DA308]" />
                <span className="tnum text-[12.5px] font-medium text-[#1E7A04]">
                  {COMPANY_INFO.gps.lat} · {COMPANY_INFO.gps.lng}
                </span>
              </div>
            </div>

            <a
              href={COMPANY_INFO.gps.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-[4px] border border-[#0A0B0B]/15 bg-[#FFFFFF] px-3.5 py-2 text-[12.5px] font-medium text-[#0A0B0B] transition-colors hover:border-[#1E7A04] hover:bg-[#1E7A04] hover:text-[#FFFFFF]"
            >
              <span>Open in Maps</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="group relative aspect-[11/10] w-full max-w-[340px] shrink-0 overflow-hidden rounded-[12px] border border-[#0A0B0B]/12 bg-[#E6E9E6] shadow-[0_12px_32px_rgba(10,11,11,0.07)] transition-shadow duration-500 hover:shadow-[0_16px_42px_rgba(10,11,11,0.11)] sm:w-[285px] lg:w-[270px] xl:w-[340px] 2xl:w-[370px]">
            <iframe
              title="Safe and Sure Projects — Hyderabad Facility Map"
              src={COMPANY_INFO.gps.embedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="h-full w-full border-0 grayscale-[18%] contrast-[1.04] saturate-[0.92] transition-[filter] duration-500 group-hover:grayscale-0 group-hover:saturate-100"
            />
          </div>
        </div>
      </div>

      {/* Bottom Colossal Closing Wordmark & Legal Row */}
      <div className="ss-grid relative z-[20] mt-5 sm:mt-6">
        <div
          data-act6-stagger
          className="col-span-full flex flex-wrap items-center gap-5 pb-3 opacity-0 sm:gap-7 sm:pb-4"
        >
          <svg
            viewBox={markViewBox}
            className="h-11 w-auto shrink-0 sm:h-16 lg:h-[4.5rem]"
            aria-hidden="true"
          >
            <path d={crescent1} fill="#0A0B0B" />
            <path d={crescent2} fill="#0A0B0B" />
            <path d={sCore} fill="#2DA308" />
          </svg>
          <p
            className="select-none font-semibold tracking-[-0.045em] text-[#0A0B0B]"
            style={{
              fontSize: "clamp(2.75rem, 7.6vw, 6.75rem)",
              lineHeight: 0.88,
            }}
          >
            Safe &amp; Sure
          </p>
        </div>

        <div className="col-span-full space-y-2.5">
          <RegistrationRow count={4} light />
          <div className="flex flex-col justify-between gap-2 text-[13px] font-medium text-[#5A605E] sm:flex-row sm:items-center">
            <span>{COMPANY_INFO.copyright}</span>
            <span>{COMPANY_INFO.tagline}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
