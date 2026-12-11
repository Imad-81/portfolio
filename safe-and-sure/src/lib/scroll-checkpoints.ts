import type Lenis from "lenis";

export interface ScrollCheckpointController {
  onLenisScroll: () => void;
  onTick: (now: number) => void;
  notifyProgrammaticScrollStart: () => void;
  notifyProgrammaticScrollEnd: () => void;
  destroy: () => void;
}

interface ScrollCheckpointOptions {
  canSnap: () => boolean;
  enabled?: boolean;
  reducedMotion?: boolean;
}

const IDLE_DELAY_MS = 420;
const VELOCITY_THRESHOLD = 0.25;
const SETTLE_TOLERANCE_PX = 10;
const DEDUPE_DISTANCE_PX = 40;
const TRAILING_COOLDOWN_MS = 120;

const SCROLL_KEYS = new Set([
  " ",
  "Spacebar",
  "PageUp",
  "PageDown",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
]);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

function measureCheckpoints(): number[] {
  const vh = window.innerHeight || 900;
  const currentScroll = window.scrollY;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
  const elements = document.querySelectorAll<HTMLElement>("[data-scroll-checkpoint]");

  const rawPoints: number[] = [];

  elements.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.height < 4) return;

    const mode = el.dataset.scrollCheckpoint ?? "center";
    const docTop = rect.top + currentScroll;

    let target = docTop;
    if (mode === "start") {
      target = docTop;
    } else if (mode === "end") {
      target = docTop + rect.height - vh;
    } else {
      if (rect.height > vh * 0.88) {
        target = docTop - Math.min(vh * 0.1, 72);
      } else {
        target = docTop + rect.height * 0.5 - vh * 0.5;
      }
    }

    const clamped = Math.max(0, Math.min(maxScroll, Math.round(target)));
    rawPoints.push(clamped);
  });

  rawPoints.sort((a, b) => a - b);

  const deduped: number[] = [];
  for (const pt of rawPoints) {
    if (deduped.length === 0 || pt - deduped[deduped.length - 1] > DEDUPE_DISTANCE_PX) {
      deduped.push(pt);
    }
  }

  return deduped;
}

function pickCheckpointTarget(
  currentY: number,
  points: number[],
  direction: -1 | 0 | 1
): number | null {
  if (points.length === 0) return null;

  let minDiff = Math.abs(points[0] - currentY);
  for (let i = 1; i < points.length; i++) {
    const diff = Math.abs(points[i] - currentY);
    if (diff < minDiff) {
      minDiff = diff;
    }
  }

  if (minDiff <= SETTLE_TOLERANCE_PX) return null;

  if (currentY <= points[0]) {
    return Math.abs(points[0] - currentY) > SETTLE_TOLERANCE_PX ? points[0] : null;
  }

  const last = points[points.length - 1];
  if (currentY >= last) {
    return Math.abs(last - currentY) > SETTLE_TOLERANCE_PX ? last : null;
  }

  let prev = points[0];
  let next = last;
  for (let i = 0; i < points.length - 1; i++) {
    if (points[i] <= currentY && currentY <= points[i + 1]) {
      prev = points[i];
      next = points[i + 1];
      break;
    }
  }

  const t = (currentY - prev) / Math.max(next - prev, 1);
  let target: number;

  if (direction > 0) {
    target = t >= 0.28 ? next : prev;
  } else if (direction < 0) {
    target = t <= 0.72 ? prev : next;
  } else {
    target = t >= 0.5 ? next : prev;
  }

  return Math.abs(target - currentY) > SETTLE_TOLERANCE_PX ? target : null;
}

export function createScrollCheckpointController(
  lenis: Lenis,
  options: ScrollCheckpointOptions
): ScrollCheckpointController {
  const enabled = (options.enabled ?? true) && !options.reducedMotion;

  let prevScrollY = typeof window !== "undefined" ? window.scrollY : 0;
  let lastDirection: -1 | 0 | 1 = 0;
  let lastUserInputAt = 0;
  let needsSnap = false;
  let isPointerDown = false;
  let isTouching = false;
  let isAutoScrolling = false;
  let isProgrammaticScrolling = false;
  let autoScrollSettledUntil = 0;

  const markUserScrollIntent = (dirHint?: -1 | 0 | 1) => {
    if (!enabled || !options.canSnap()) return;
    lastUserInputAt = performance.now();
    needsSnap = true;
    isAutoScrolling = false;
    if (dirHint !== undefined && dirHint !== 0) {
      lastDirection = dirHint;
    }
  };

  const onWheel = (e: WheelEvent) => {
    const dir: -1 | 0 | 1 = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0;
    markUserScrollIntent(dir);
  };

  const onTouchStart = () => {
    isTouching = true;
    lastUserInputAt = performance.now();
    isAutoScrolling = false;
  };

  const onTouchMove = () => {
    markUserScrollIntent();
  };

  const onTouchEnd = () => {
    isTouching = false;
    lastUserInputAt = performance.now();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    isPointerDown = true;
    lastUserInputAt = performance.now();
    isAutoScrolling = false;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    isPointerDown = false;
    lastUserInputAt = performance.now();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (isEditableTarget(e.target)) return;
    if (!SCROLL_KEYS.has(e.key)) return;

    let dir: -1 | 0 | 1 = 0;
    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "End" || (e.key === " " && !e.shiftKey)) {
      dir = 1;
    } else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "Home" || (e.key === " " && e.shiftKey)) {
      dir = -1;
    }
    markUserScrollIntent(dir);
  };

  if (enabled && typeof window !== "undefined") {
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("keydown", onKeyDown, { passive: true });
  }

  return {
    onLenisScroll: () => {
      if (!enabled) return;
      const currentY = window.scrollY;
      const delta = currentY - prevScrollY;
      prevScrollY = currentY;

      if (Math.abs(delta) > 0.5) {
        lastDirection = delta > 0 ? 1 : -1;
      }

      if (
        !isAutoScrolling &&
        !isProgrammaticScrolling &&
        performance.now() > autoScrollSettledUntil &&
        options.canSnap()
      ) {
        needsSnap = true;
      }
    },

    onTick: (now: number) => {
      if (!enabled) return;
      if (!options.canSnap()) return;
      if (!needsSnap) return;
      if (isAutoScrolling || isProgrammaticScrolling || isPointerDown || isTouching) return;
      if (now - lastUserInputAt < IDLE_DELAY_MS) return;
      if (Math.abs(lenis.velocity || 0) >= VELOCITY_THRESHOLD) return;

      needsSnap = false;

      const currentY = window.scrollY;
      const points = measureCheckpoints();
      const target = pickCheckpointTarget(currentY, points, lastDirection);
      if (target === null) return;

      const distance = Math.abs(target - currentY);
      const vh = window.innerHeight || 900;
      const duration = Math.min(2.2, Math.max(1.25, 1.25 + (distance / vh) * 0.95));

      isAutoScrolling = true;
      lenis.scrollTo(target, {
        duration,
        easing: (t) => 1 - Math.pow(1 - t, 4.2),
        lock: false,
        onComplete: () => {
          isAutoScrolling = false;
          autoScrollSettledUntil = performance.now() + TRAILING_COOLDOWN_MS;
        },
      });
    },

    notifyProgrammaticScrollStart: () => {
      isProgrammaticScrolling = true;
      isAutoScrolling = false;
      needsSnap = false;
    },

    notifyProgrammaticScrollEnd: () => {
      isProgrammaticScrolling = false;
      needsSnap = false;
      autoScrollSettledUntil = performance.now() + TRAILING_COOLDOWN_MS;
    },

    destroy: () => {
      if (!enabled || typeof window === "undefined") return;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
