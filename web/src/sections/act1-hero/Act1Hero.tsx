"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useShell } from "@/src/components/shell/ClientShell";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { HERO_DATA } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const HeroFluidCanvas = dynamic(() => import("./HeroFluidCanvas"), {
  ssr: false,
});

export function Act1Hero() {
  const { openContact, scrollToTarget, preloaderComplete, lenisVelocityRef } = useShell();

  const sectionRef = useRef<HTMLElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);

  const [fluidReady, setFluidReady] = useState(false);
  const [heroActive, setHeroActive] = useState(true);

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

  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid) return;
    if (heroActive) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [heroActive]);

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
          scrollProgressRef.current = self.progress;
          scrollVelocityRef.current = lenisVelocityRef.current || self.getVelocity() * 0.04;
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
            start: "58% bottom",
            end: "90% bottom",
            scrub: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [lenisVelocityRef]);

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
      <div className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden pb-6 pt-20 sm:pb-8 sm:pt-24">
        {/* Native fallback / texture source video (stays 100% visible until WebGL renders 2 live frames) */}
        <video
          ref={videoElRef}
          src={HERO_DATA.videoSrc}
          poster={HERO_DATA.posterSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className={`pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover transition-opacity duration-500 ${
            fluidReady ? "opacity-0" : "opacity-100"
          }`}
        />

        {/* Readability vignette when native video fallback is showing */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-500 ${
            fluidReady ? "opacity-0" : "opacity-100"
          }`}
          style={{
            background:
              "radial-gradient(ellipse 68% 54% at 50% 50%, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.22) 100%), linear-gradient(180deg, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.16) 42%, rgba(0,0,0,0.68) 100%)",
          }}
        />

        {/* Detaching rounded WebGL Hero Video Quad */}
        <HeroFluidCanvas
          active={heroActive}
          videoElRef={videoElRef}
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
              className="font-semibold tracking-[-0.035em] text-[#F5F5F7] drop-shadow-[0_4px_24px_rgba(0,0,0,0.35)]"
              style={{
                fontSize: "var(--t-hero)",
                lineHeight: 0.96,
              }}
            >
              <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                <span data-hero-line className="block will-change-transform">
                  Engineering
                </span>
              </span>
              <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                <span data-hero-line className="block will-change-transform">
                  systems you can feel.
                </span>
              </span>
            </h1>

            <p
              data-hero-stagger
              className="mx-auto mt-5 max-w-[46ch] text-[15px] leading-[1.55] text-[#F5F5F7]/85 opacity-0 sm:mt-6 sm:text-[18px]"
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
                onClick={openContact}
                className="ss-btn ss-btn--light"
              >
                <span className="ss-btn__dot" />
                <span className="ss-btn__label">{HERO_DATA.primaryCta}</span>
                <ArrowRight className="ss-btn__arrow h-4 w-4" />
              </button>

              <button
                type="button"
                data-magnetic
                onClick={scrollPastHero}
                className="ss-btn group border border-[#F5F5F7]/22 bg-[#08090A]/65 text-[#F5F5F7] backdrop-blur-md"
              >
                <span className="ss-btn__label">{HERO_DATA.secondaryCta}</span>
                <ArrowDown className="h-4 w-4 text-[#8FE33C] transition-[transform,color] duration-200 group-hover:translate-y-0.5 group-hover:text-[#F5F5F7] group-focus-visible:translate-y-0.5 group-focus-visible:text-[#F5F5F7]" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Registration Row & Scroll-Scrubbed Act 1 Exit Transition Cue */}
        <div className="ss-grid relative z-10 w-full">
          <div className="col-span-full flex flex-col gap-3">
            <div
              data-hero-exit-cue
              className="tnum flex items-center justify-between gap-4 text-[13px] font-medium opacity-0"
            >
              <span className="text-[#8FE33C]">01 · Handing off</span>
              <span className="tracking-[0.04em] uppercase text-[#F5F5F7]/85">
                Next · Experience &amp; Leadership
              </span>
              <span className="hidden text-[#A3AAA7] sm:inline">Hyderabad, India</span>
            </div>

            <div data-hero-stagger className="opacity-0">
              <RegistrationRow count={4} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
