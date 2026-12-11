"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  createScrollCheckpointController,
  type ScrollCheckpointController,
} from "@/src/lib/scroll-checkpoints";
import { Act0Preloader } from "@/src/sections/act0-preloader/Act0Preloader";
import { BackdropPolarityLayer } from "./BackdropPolarityLayer";
import { ContactDrawer } from "./ContactDrawer";
import { CornerHud } from "./CornerHud";
import { MagneticCursor } from "./MagneticCursor";
import { NanoOrb } from "./NanoOrb";

gsap.registerPlugin(ScrollTrigger);

// Flip to true to re-enable slow magnetic scroll checkpoints once layout development is done
const ENABLE_SCROLL_CHECKPOINTS = false;

interface ShellContextValue {
  openContact: () => void;
  scrollToTarget: (selector: string) => void;
  preloaderComplete: boolean;
  lenisVelocityRef: React.RefObject<number>;
  lenisScrollRef: React.RefObject<number>;
}

const ShellContext = createContext<ShellContextValue>({
  openContact: () => {},
  scrollToTarget: () => {},
  preloaderComplete: false,
  lenisVelocityRef: { current: 0 },
  lenisScrollRef: { current: 0 },
});

export function useShell() {
  return useContext(ShellContext);
}

export function ClientShell({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const lenisVelocityRef = useRef(0);
  const lenisScrollRef = useRef(0);
  const checkpointCtrlRef = useRef<ScrollCheckpointController | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [preloaderComplete, setPreloaderComplete] = useState(false);
  const [polarity, setPolarity] = useState<"dark" | "paper">("paper");
  const contactOpenRef = useRef(contactOpen);
  const preloaderCompleteRef = useRef(preloaderComplete);

  useEffect(() => {
    contactOpenRef.current = contactOpen;
  }, [contactOpen]);

  useEffect(() => {
    preloaderCompleteRef.current = preloaderComplete;
  }, [preloaderComplete]);

  const scrollToTarget = useCallback((selector: string) => {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return;
    if (lenisRef.current) {
      checkpointCtrlRef.current?.notifyProgrammaticScrollStart();
      lenisRef.current.scrollTo(el, {
        duration: 1.35,
        onComplete: () => {
          checkpointCtrlRef.current?.notifyProgrammaticScrollEnd();
        },
      });
    } else {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lenisScrollRef.current = window.scrollY;
    const lenis = new Lenis({
      lerp: reduced ? 1 : 0.12,
      smoothWheel: !reduced,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.15,
    });
    lenisRef.current = lenis;

    const checkpointCtrl = createScrollCheckpointController(lenis, {
      canSnap: () => preloaderCompleteRef.current && !contactOpenRef.current,
      enabled: ENABLE_SCROLL_CHECKPOINTS,
      reducedMotion: reduced,
    });
    checkpointCtrlRef.current = checkpointCtrl;

    lenis.on("scroll", () => {
      lenisVelocityRef.current = lenis.velocity || 0;
      lenisScrollRef.current = lenis.scroll;
      checkpointCtrl.onLenisScroll();
      ScrollTrigger.update();
    });

    const onTicker = (time: number) => {
      lenis.raf(time * 1000);
      lenisVelocityRef.current = lenis.velocity || 0;
      lenisScrollRef.current = lenis.scroll;
      checkpointCtrl.onTick(performance.now());
    };

    gsap.ticker.add(onTicker);
    gsap.ticker.lagSmoothing(0);

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.removeEventListener("resize", onResize);
      gsap.ticker.remove(onTicker);
      checkpointCtrl.destroy();
      checkpointCtrlRef.current = null;
      lenis.destroy();
    };
  }, []);

  return (
    <ShellContext.Provider
      value={{
        openContact: () => setContactOpen(true),
        scrollToTarget,
        preloaderComplete,
        lenisVelocityRef,
        lenisScrollRef,
      }}
    >
      <Act0Preloader onComplete={() => setPreloaderComplete(true)} />

      <CornerHud
        polarity={polarity}
        onOpenContact={() => setContactOpen(true)}
        scrollToTarget={scrollToTarget}
      />

      <MagneticCursor polarity={polarity} />

      <NanoOrb />

      <BackdropPolarityLayer onPolarityChange={setPolarity} />

      <main className="relative z-[10]">{children}</main>

      <ContactDrawer
        open={contactOpen}
        onClose={() => setContactOpen(false)}
      />
    </ShellContext.Provider>
  );
}
