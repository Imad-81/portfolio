"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useShell } from "@/src/components/shell/ClientShell";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { HERO_DATA, PORTFOLIO_INFO } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const HeroFluidCanvas = dynamic(() => import("./HeroFluidCanvas"), {
  ssr: false,
});

export function Act1Hero() {
  const { scrollToTarget, preloaderComplete, lenisVelocityRef } = useShell();

  const sectionRef = useRef<HTMLElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const fluidReadyRef = useRef(false);
  const roundedRef = useRef(false);

  const [fluidReady, setFluidReady] = useState(false);
  const [heroActive, setHeroActive] = useState(true);

  useEffect(() => {
    fluidReadyRef.current = fluidReady;
  }, [fluidReady]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setHeroActive(entry.isIntersecting),
      { rootMargin: "20% 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // GSAP line-masked entrance choreography when preloader opens
  useEffect(() => {
    if (!preloaderComplete || !sectionRef.current) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set("[data-hero-line]", { yPercent: 0, rotateZ: 0 });
        gsap.set("[data-hero-stagger]", { y: 0, opacity: 1 });
        return;
      }

      gsap.fromTo(
        "[data-hero-line]",
        { yPercent: 135, rotateZ: 1.2 },
        {
          yPercent: 0,
          rotateZ: 0,
          duration: 1.05,
          stagger: 0.11,
          ease: "power4.out",
        }
      );

      gsap.fromTo(
        "[data-hero-stagger]",
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.08,
          delay: 0.16,
          ease: "power3.out",
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [preloaderComplete]);

  // GSAP scroll-scrubbed exit choreography across 185svh runway
  useEffect(() => {
    if (!sectionRef.current) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          scrollProgressRef.current = p;
          scrollVelocityRef.current = lenisVelocityRef.current || self.getVelocity() * 0.04;

          // Pure GPU compositor detach-and-shrink for mobile / low-tier where WebGL fluid canvas is skipped.
          const paperEl = paperRef.current;
          if (!fluidReadyRef.current && paperEl) {
            const tInset = Math.max(0, Math.min(1, (p - 0.06) / 0.86));
            const smoothInset = tInset * tInset * (3 - 2 * tInset) * 0.15;
            const scale = 1 - smoothInset;
            const shiftPct = -smoothInset * 7;
            paperEl.style.transform = `translate3d(0, ${shiftPct.toFixed(3)}%, 0) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;

            const shouldRound = p > 0.04;
            if (shouldRound !== roundedRef.current) {
              roundedRef.current = shouldRound;
              paperEl.style.borderRadius = shouldRound ? "26px" : "0px";
            }
          }
        },
      });

      gsap.to("[data-hero-copy]", {
        y: reduced ? 0 : -72,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "50% top",
          scrub: true,
        },
      });

      gsap.fromTo(
        "[data-hero-exit-cue]",
        { y: reduced ? 0 : 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "70% bottom",
            end: "95% bottom",
            scrub: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [lenisVelocityRef]);

  const scrollToContactForm = () => {
    scrollToTarget("#footer-contact-form");
    window.setTimeout(() => {
      document.getElementById("footer-name")?.focus({ preventScroll: true });
    }, 1100);
  };

  const scrollPastHero = () => {
    scrollToTarget("#act2-lifecycle");
  };

  return (
    <section
      id="act1-hero"
      ref={sectionRef}
      data-scroll-checkpoint="start"
      aria-label="Hero — Shaik Imaduddin Portfolio"
      className="relative h-[185svh] w-full bg-transparent"
    >
      <div className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden pb-4 pt-20 sm:pb-6 sm:pt-24">
        {/* Static white/paper gradient layer (also drives pure-GPU mobile exit transition) */}
        <div
          ref={paperRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[1] will-change-transform transition-[opacity,border-radius] duration-300 ${
            fluidReady ? "opacity-0" : "opacity-100"
          }`}
          style={{
            background:
              "radial-gradient(ellipse 68% 54% at 50% 50%, #FFFFFF 0%, #F4F4F4 100%)",
          }}
        />

        {/* Detaching rounded WebGL Hero Monochrome Field */}
        <HeroFluidCanvas
          active={heroActive}
          scrollProgressRef={scrollProgressRef}
          scrollVelocityRef={scrollVelocityRef}
          onReady={() => setFluidReady(true)}
        />

        {/* Centered Foreground Kinetic Typography & Controls */}
        <div className="ss-grid relative z-10 flex-1 items-center">
          <div
            data-hero-copy
            className="col-span-full mx-auto flex max-w-[74rem] flex-col items-center text-center"
          >
            <h1
              className="font-semibold tracking-[-0.04em] text-[#0A0A0A]"
              style={{
                fontSize: "var(--t-hero)",
                lineHeight: 0.96,
              }}
            >
              <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                <span data-hero-line className="block will-change-transform">
                  {PORTFOLIO_INFO.fullName}
                </span>
              </span>
            </h1>

            <p
              data-hero-stagger
              className="mt-4 text-[12px] font-medium uppercase tracking-[0.24em] text-[#737373] opacity-0 sm:mt-5 sm:text-[13px]"
            >
              {PORTFOLIO_INFO.roles.join(" · ")}
            </p>

            <p
              data-hero-stagger
              className="mt-3 font-medium tracking-[-0.025em] text-[#0A0A0A] opacity-0 sm:mt-4"
              style={{ fontSize: "var(--t-lead)", lineHeight: 1.25 }}
            >
              {HERO_DATA.headline}
            </p>

            <p
              data-hero-stagger
              className="mx-auto mt-3 max-w-[48ch] text-[15px] leading-[1.55] text-[#525252] opacity-0 sm:mt-4 sm:text-[17px]"
            >
              {HERO_DATA.support}
            </p>

            <div
              data-hero-stagger
              className="mt-7 flex flex-wrap items-center justify-center gap-3 opacity-0 sm:mt-8"
            >
              <button
                type="button"
                data-magnetic
                onClick={scrollToContactForm}
                className="ss-btn ss-btn--dark"
              >
                <span className="ss-btn__dot" />
                <span className="ss-btn__label">Contact form</span>
                <ArrowRight className="ss-btn__arrow h-4 w-4" />
              </button>

              <button
                type="button"
                data-magnetic
                onClick={scrollPastHero}
                className="ss-btn group border border-[#0A0A0A]/20 bg-[#FFFFFF]/95 text-[#0A0A0A] hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
              >
                <span className="ss-btn__label">{HERO_DATA.secondaryCta}</span>
                <ArrowDown className="h-4 w-4 text-[#0A0A0A] transition-[transform,color] duration-200 group-hover:translate-y-0.5 group-hover:text-[#FFFFFF] group-focus-visible:translate-y-0.5 group-focus-visible:text-[#FFFFFF]" />
              </button>
            </div>

            <nav
              data-hero-stagger
              aria-label="Profile and resume links"
              className="mt-6 flex flex-wrap items-center justify-center gap-7 opacity-0 sm:gap-10"
            >
              {[
                { label: "LinkedIn", href: PORTFOLIO_INFO.links.linkedin, download: false },
                { label: "GitHub", href: PORTFOLIO_INFO.links.github, download: false },
                { label: "Resume", href: PORTFOLIO_INFO.links.resume, download: true },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  download={item.download ? "Shaik_Imaduddin_Resume.pdf" : undefined}
                  target={item.download ? undefined : "_blank"}
                  rel={item.download ? undefined : "noopener noreferrer"}
                  className="group inline-flex items-center gap-1.5 py-1 text-[13px] font-medium uppercase tracking-[0.14em] text-[#0A0A0A] transition-colors hover:text-[#525252]"
                >
                  <span className="relative">
                    {item.label}
                    <span className="absolute -bottom-0.5 left-0 h-[1px] w-0 bg-[#0A0A0A] transition-[width] duration-200 group-hover:w-full" />
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom Registration Row & Scroll-Scrubbed Act 1 Exit Transition Cue */}
        <div className="ss-grid relative z-10 w-full">
          <div className="col-span-full flex flex-col gap-2">
            <div
              data-hero-exit-cue
              className="tnum flex items-center justify-between gap-4 text-[13px] font-medium opacity-0"
            >
              <span className="text-[#FFFFFF]">01 · Handing off</span>
              <span className="tracking-[0.04em] uppercase text-[#D4D4D4]">
                Next · Experience &amp; Leadership
              </span>
              <span className="hidden text-[#A3A3A3] sm:inline">Hyderabad, India</span>
            </div>

            <div data-hero-stagger className="opacity-0">
              <RegistrationRow count={4} neutral />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
