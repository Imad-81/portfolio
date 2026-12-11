"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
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
ScrollTrigger.config({ ignoreMobileResize: true });

// Flip to true to re-enable slow magnetic scroll checkpoints once layout development is done
const ENABLE_SCROLL_CHECKPOINTS = false;

function ShellChromeOverlay({
  openContact,
  scrollToTarget,
}: {
  openContact: () => void;
  scrollToTarget: (selector: string) => void;
}) {
  const [polarity, setPolarity] = useState<"dark" | "paper">("paper");

  return (
    <>
      <CornerHud
        polarity={polarity}
        onOpenContact={openContact}
        scrollToTarget={scrollToTarget}
      />

      <MagneticCursor polarity={polarity} />

      <BackdropPolarityLayer onPolarityChange={setPolarity} />
    </>
  );
}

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
  const contactOpenRef = useRef(contactOpen);
  const preloaderCompleteRef = useRef(preloaderComplete);

  const openContact = useCallback(() => setContactOpen(true), []);
  const handlePreloaderComplete = useCallback(() => setPreloaderComplete(true), []);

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
    const isTouchOrNarrow =
      window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024;
    lenisScrollRef.current = window.scrollY;

    let lastW = window.innerWidth;
    let refreshTimer = 0;
    const onResize = () => {
      const nextW = window.innerWidth;
      if (nextW === lastW) return;
      lastW = nextW;
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    };
    window.addEventListener("resize", onResize, { passive: true });

    // On mobile/tablet touch devices, let the browser's native compositor momentum handle
    // scrolling at full 60/120fps without a continuous Lenis ticker loop on the main thread.
    if (isTouchOrNarrow) {
      const onNativeScroll = () => {
        lenisScrollRef.current = window.scrollY;
      };
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      return () => {
        window.clearTimeout(refreshTimer);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("scroll", onNativeScroll);
      };
    }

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

    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener("resize", onResize);
      gsap.ticker.remove(onTicker);
      checkpointCtrl.destroy();
      checkpointCtrlRef.current = null;
      lenisRef.current = null;
      lenis.destroy();
    };
  }, []);

  const shellValue = useMemo(
    () => ({
      openContact,
      scrollToTarget,
      preloaderComplete,
      lenisVelocityRef,
      lenisScrollRef,
    }),
    [openContact, scrollToTarget, preloaderComplete]
  );

  return (
    <ShellContext.Provider value={shellValue}>
      <Act0Preloader onComplete={handlePreloaderComplete} />

      <ShellChromeOverlay
        openContact={openContact}
        scrollToTarget={scrollToTarget}
      />

      <NanoOrb />

      <main className="relative z-[10]">{children}</main>

      <ContactDrawer
        open={contactOpen}
        onClose={() => setContactOpen(false)}
      />
    </ShellContext.Provider>
  );
}
