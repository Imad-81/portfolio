"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useShell } from "@/src/components/shell/ClientShell";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { ACT4_DEPTH } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const Act4VideoJellyCanvas = dynamic(() => import("./Act4VideoJellyCanvas"), {
  ssr: false,
});

export function Act4Depth() {
  const { lenisVelocityRef, lenisScrollRef } = useShell();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  const [loadTrigger, setLoadTrigger] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);
  const [chapterIdx, setChapterIdx] = useState(0);
  const errorRetriesRef = useRef(0);

  const activeChapter = ACT4_DEPTH.chapters[chapterIdx] ?? ACT4_DEPTH.chapters[0];

  // Trigger 1: user approaches Act 4. Trigger 2: browser is idle shortly after page load.
  // Whichever fires first latches permanently so the video is always ready before it is needed.
  useEffect(() => {
    const el = sectionRef.current;
    let idleTimer = 0;
    let obs: IntersectionObserver | null = null;

    if (el) {
      obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setLoadTrigger(true);
            obs?.disconnect();
          }
        },
        { rootMargin: "220% 0px" }
      );
      obs.observe(el);
    }

    const arm = () => {
      idleTimer = window.setTimeout(() => setLoadTrigger(true), 2500);
    };
    if (document.readyState === "complete") {
      arm();
    } else {
      window.addEventListener("load", arm, { once: true });
    }

    return () => {
      obs?.disconnect();
      window.clearTimeout(idleTimer);
      window.removeEventListener("load", arm);
    };
  }, []);

  // Download the full file into memory and play it from a blob URL. This removes all dependence on
  // HTTP Range support (Safari refuses to play/seek video from servers without it), makes seeking
  // instant, and retries with backoff on network failure before falling back to direct streaming.
  useEffect(() => {
    if (!loadTrigger) return;
    let cancelled = false;
    let objectUrl: string | undefined;
    const ctrl = new AbortController();

    const run = async () => {
      for (let attempt = 0; attempt < 3 && !cancelled; attempt++) {
        try {
          const res = await fetch(ACT4_DEPTH.videoSrc, {
            signal: ctrl.signal,
            cache: "force-cache",
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const raw = await res.blob();
          if (cancelled) return;
          if (raw.size < 100_000) throw new Error("Video payload too small");
          const blob = raw.type === "video/mp4" ? raw : new Blob([raw], { type: "video/mp4" });
          objectUrl = URL.createObjectURL(blob);
          setVideoUrl(objectUrl);
          return;
        } catch {
          if (cancelled) return;
          await new Promise((r) => window.setTimeout(r, 800 * (attempt + 1)));
        }
      }
      if (!cancelled) setVideoUrl(ACT4_DEPTH.videoSrc);
    };
    void run();

    return () => {
      cancelled = true;
      ctrl.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [loadTrigger]);

  // Force muted at the DOM level: React does not reliably emit the `muted` attribute, and an
  // unmuted video is blocked by autoplay policy (the classic "sometimes does not play" bug).
  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
  }, [videoUrl]);

  const handleVideoError = () => {
    const vid = videoElRef.current;
    if (!vid) return;
    // Blob failed to decode -> fall back to the direct URL once; then retry loading a few times.
    if (videoUrl && videoUrl !== ACT4_DEPTH.videoSrc) {
      setVideoUrl(ACT4_DEPTH.videoSrc);
      return;
    }
    if (errorRetriesRef.current < 3) {
      errorRetriesRef.current += 1;
      window.setTimeout(() => videoElRef.current?.load(), 1200 * errorRetriesRef.current);
    }
  };

  useEffect(() => {
    if (!sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-act4-headline-line]",
        { yPercent: 135, rotateZ: 1.0 },
        {
          yPercent: 0,
          rotateZ: 0,
          duration: 1.0,
          stagger: 0.1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        "[data-act4-stagger]",
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 72%",
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="act4-depth"
      ref={sectionRef}
      aria-label="Inside the plant architecture"
      className="relative h-[560svh] w-full bg-transparent"
    >
      <div
        data-act4-stage
        className="sticky top-0 flex h-[100svh] w-full items-center overflow-hidden"
      >
        {/* Scrub-optimized short-GOP reversed cinema source (proximity-preloaded) */}
        <video
          ref={videoElRef}
          src={videoUrl}
          poster={ACT4_DEPTH.posterSrc}
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          onError={handleVideoError}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.001]"
        />

        <Act4VideoJellyCanvas
          sectionRef={sectionRef}
          videoElRef={videoElRef}
          lenisVelocityRef={lenisVelocityRef}
          lenisScrollRef={lenisScrollRef}
          onReady={() => setReady(true)}
          onChapterChange={setChapterIdx}
        />

        {/* Initial Split Presentation: Chip Card Left + Editorial Text Right */}
        <div className="ss-grid relative z-[20] w-full items-center gap-y-10">
          <div className="col-span-4 sm:col-span-6 lg:col-span-7">
            <div
              data-act4-slot
              className={`relative aspect-[16/10] w-full overflow-hidden rounded-[22px] ${
                ready
                  ? ""
                  : "border border-[#0A0B0B]/10 shadow-[0_18px_38px_-14px_rgba(10,14,12,0.16)]"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ACT4_DEPTH.posterSrc}
                alt="Control silicon die core"
                className={`h-full w-full object-cover transition-opacity duration-500 ${
                  ready ? "pointer-events-none opacity-0" : "opacity-100"
                }`}
              />
            </div>
          </div>

          <div
            data-act4-intro
            className="col-span-4 will-change-transform sm:col-span-6 lg:col-span-5 lg:pl-10"
          >
            <p
              data-act4-stagger
              className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#1E7A04] opacity-0"
            >
              {ACT4_DEPTH.eyebrow}
            </p>

            <h2
              className="mt-4 font-semibold tracking-[-0.035em] text-[#0A0B0B]"
              style={{
                fontSize: "var(--t-h2)",
                lineHeight: 1.02,
                marginLeft: "-0.02em",
              }}
            >
              {ACT4_DEPTH.headlineLines.map((line) => (
                <span key={line} className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                  <span data-act4-headline-line className="block will-change-transform">
                    {line}
                  </span>
                </span>
              ))}
            </h2>

            <p
              data-act4-stagger
              className="mt-5 max-w-[44ch] text-[16px] leading-[1.55] text-[#3E4341] opacity-0 sm:text-[17px]"
            >
              {ACT4_DEPTH.summary}
            </p>

            <p
              data-act4-stagger
              className="mt-6 text-[13px] font-medium text-[#5A605E] opacity-0"
            >
              {ACT4_DEPTH.controlCue}
            </p>
          </div>
        </div>

        {/* Minimal Full-Screen Scroll-Control Telemetry HUD */}
        <div
          data-act4-hud
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[25] pb-7 opacity-0 sm:pb-10"
        >
          <div className="ss-grid items-end gap-y-5">
            <div className="col-span-4 sm:col-span-6 lg:col-span-7">
              <div className="flex items-center gap-3 text-[13px] font-medium">
                <span className="tnum text-[#8FE33C]">{activeChapter.index}</span>
                <span className="uppercase tracking-[0.04em] text-[#F5F5F7]">
                  {activeChapter.title}
                </span>
              </div>
              <p className="mt-1.5 max-w-[48ch] text-[14px] leading-[1.5] text-[#F5F5F7]/75">
                {activeChapter.caption}
              </p>
            </div>

            <div className="col-span-4 flex flex-col gap-2.5 sm:col-span-6 lg:col-span-5 lg:items-end">
              <div className="flex w-full items-center justify-between text-[13px] font-medium lg:max-w-[19rem]">
                <span data-act4-dir className="text-[#F5F5F7]/75">
                  Auto-cruising · 0.5×
                </span>
                <span data-act4-pct className="tnum text-[#8FE33C]">
                  00%
                </span>
              </div>
              <div className="h-[2px] w-full overflow-hidden bg-[#F5F5F7]/20 lg:max-w-[19rem]">
                <div
                  data-act4-bar
                  className="h-full w-full origin-left bg-[#8FE33C]"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Act 1-style Scroll-Scrubbed Exit Handoff Bar */}
        <div
          data-act4-exit-cue
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[25] pb-7 opacity-0 sm:pb-10"
        >
          <div className="ss-grid">
            <div className="col-span-full flex flex-col gap-3">
              <div className="flex items-center justify-between text-[13px] font-medium">
                <span className="text-[#8FE33C]">04  Handing off</span>
                <span className="uppercase tracking-[0.04em] text-[#F5F5F7]/85">
                  Next · Partners &amp; clients
                </span>
                <span className="text-[#86868B]">Pan-India footprint</span>
              </div>
              <RegistrationRow count={4} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
