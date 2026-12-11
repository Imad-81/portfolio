"use client";

import { useEffect, useState } from "react";
import {
  crescent1,
  crescent2,
  markViewBox,
  sCore,
} from "@/src/components/brand/paths.generated";

const NAV_LINKS = [
  { label: "Experience", href: "#act2-lifecycle" },
  { label: "Projects", href: "#act3-projects" },
  { label: "Stack", href: "#act5-partners" },
  { label: "Contact", href: "#act6-footer" },
] as const;

export function CornerHud({
  polarity,
  scrollToTarget,
}: {
  polarity: "dark" | "paper";
  onOpenContact?: () => void;
  scrollToTarget: (selector: string) => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const isPaper = polarity === "paper";

  const handleNav = (href: string) => {
    setMobileOpen(false);
    scrollToTarget(href);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[60] flex items-center justify-between px-6 py-5 transition-colors duration-300 sm:px-10 lg:px-14">
        {/* Left: Brand Mark + Wordmark */}
        <a
          href="#act1-hero"
          onClick={(e) => {
            e.preventDefault();
            handleNav("#act1-hero");
          }}
          className="inline-flex items-center gap-2.5 py-1 transition-opacity hover:opacity-85"
        >
          <svg viewBox={markViewBox} className="h-7 w-auto" aria-hidden="true">
            <path
              d={crescent1}
              fill={isPaper ? "#0A0A0A" : "#FFFFFF"}
              className="transition-colors duration-300"
            />
            <path
              d={crescent2}
              fill={isPaper ? "#0A0A0A" : "#FFFFFF"}
              className="transition-colors duration-300"
            />
            <path
              d={sCore}
              fill={isPaper ? "#737373" : "#A3A3A3"}
              className="transition-colors duration-300"
            />
          </svg>
          <span
            className={`text-[15px] font-semibold tracking-[-0.02em] transition-colors duration-300 ${
              isPaper ? "text-[#0A0A0A]" : "text-[#FFFFFF]"
            }`}
          >
            IMAD
          </span>
        </a>

        {/* Desktop: Simple Inline Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex lg:gap-9"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                handleNav(item.href);
              }}
              className={`text-[14px] font-medium tracking-[-0.01em] transition-colors duration-200 ${
                isPaper
                  ? "text-[#0A0A0A]/75 hover:text-[#0A0A0A]"
                  : "text-[#FFFFFF]/80 hover:text-[#FFFFFF]"
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Mobile: Minimal Text Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className={`py-1 text-[14px] font-medium transition-colors duration-200 md:hidden ${
            isPaper ? "text-[#0A0A0A]" : "text-[#FFFFFF]"
          }`}
        >
          {mobileOpen ? "Close" : "Menu"}
        </button>
      </header>

      {/* Mobile Compact Dropdown */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className={`fixed inset-x-4 top-16 z-[58] rounded-[10px] border p-5 backdrop-blur-md md:hidden ${
            isPaper
              ? "border-[#0A0B0B]/12 bg-[#F3F4F3]/95 text-[#0A0B0B]"
              : "border-[#F5F5F7]/12 bg-[#0B0D0C]/95 text-[#F5F5F7]"
          }`}
        >
          <ul className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.href);
                  }}
                  className="block py-1 text-[16px] font-medium tracking-[-0.01em]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
