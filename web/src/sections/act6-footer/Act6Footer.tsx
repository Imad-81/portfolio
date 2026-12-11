"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  crescent1,
  crescent2,
  markViewBox,
  sCore,
} from "@/src/components/brand/paths.generated";
import { useShell } from "@/src/components/shell/ClientShell";
import { GithubContributionGraph } from "@/src/components/shell/GithubContributionGraph";
import { RegistrationRow } from "@/src/components/shell/RegistrationRow";
import { PORTFOLIO_INFO } from "@/src/content/site-data";

gsap.registerPlugin(ScrollTrigger);

const FOOTER_NAV = [
  { index: "01", label: "Overview", href: "#act1-hero" },
  { index: "02", label: "Experience & leadership", href: "#act2-lifecycle" },
  { index: "03", label: "Selected projects", href: "#act3-projects" },
  { index: "04", label: "Stack & capabilities", href: "#act5-partners" },
] as const;

export function Act6Footer() {
  const { openContact, scrollToTarget } = useShell();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [formState, setFormState] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name || !formState.email || !formState.message) return;

    setStatus("submitting");
    window.setTimeout(() => {
      setStatus("success");
      setFormState({ name: "", email: "", message: "" });
    }, 600);
  };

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
      aria-label="Contact and portfolio footer"
      className="relative flex min-h-[100dvh] flex-col justify-between bg-[#FFFFFF] pt-24 pb-6 [contain:layout_style] sm:pt-28 sm:pb-8 lg:pt-24 lg:pb-8"
    >
      {/* Top dynamic curved white paper wave locked natively in document flow */}
      <div
        aria-hidden="true"
        data-arch="b6-top"
        style={{ transformOrigin: "50% 100%", transform: "scale3d(1, 0.3, 1)" }}
        className="pointer-events-none absolute inset-x-0 bottom-full -mb-px h-24 overflow-hidden will-change-transform sm:h-36"
      >
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="h-full w-full">
          <path fill="#FFFFFF" d="M 0 100 Q 500 -100 1000 100 L 1000 102 L 0 102 Z" />
        </svg>
      </div>
      {/* Top Monumental Call to Action + GitHub Contribution Graph */}
      <div className="ss-grid relative z-[20] items-start gap-y-8">
        <div className="col-span-4 sm:col-span-6 lg:col-span-6">
          <p
            data-act6-stagger
            className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#525252] opacity-0"
          >
            04  Get in touch
          </p>

          <h2
            className="mt-3 font-semibold tracking-[-0.038em] text-[#0A0A0A]"
            style={{
              fontSize: "clamp(2.1rem, 3.8vw, 4.25rem)",
              lineHeight: 0.96,
              marginLeft: "-0.03em",
            }}
          >
            <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
              <span data-act6-headline-line className="block will-change-transform">
                Ready to build
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
              <span data-act6-headline-line className="block will-change-transform">
                something real.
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
              <span className="ss-btn__label">Get in touch</span>
              <ArrowRight className="ss-btn__arrow h-4 w-4" />
            </button>

            <a
              href={PORTFOLIO_INFO.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[15px] font-medium text-[#0A0A0A]/80 underline decoration-[#0A0A0A]/25 underline-offset-4 transition-colors hover:text-[#0A0A0A] hover:decoration-[#0A0A0A]"
            >
              github.com/Imad-81
            </a>

            <a
              href={PORTFOLIO_INFO.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[15px] font-medium text-[#0A0A0A]/80 underline decoration-[#0A0A0A]/25 underline-offset-4 transition-colors hover:text-[#0A0A0A] hover:decoration-[#0A0A0A]"
            >
              linkedin.com/in/shaikimad
            </a>
          </div>
        </div>

        <div
          data-act6-stagger
          className="col-span-4 flex flex-col gap-4 opacity-0 sm:col-span-6 lg:col-span-6 lg:items-end"
        >
          <GithubContributionGraph />
          <button
            type="button"
            data-magnetic
            onClick={() => scrollToTarget("#act1-hero")}
            className="inline-flex w-fit items-center gap-2.5 rounded-[2px] border border-[#0A0A0A]/15 bg-[#FFFFFF]/80 px-4 py-2.5 text-[13px] font-medium text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" />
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
          <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#737373]">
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
                  className="inline-flex items-baseline gap-3 text-[16px] font-medium tracking-[-0.015em] text-[#0A0A0A] transition-colors hover:text-[#525252]"
                >
                  <span className="tnum text-[13px] text-[#737373]">{item.index}</span>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 2: Direct Links */}
        <div data-act6-stagger className="col-span-4 opacity-0 sm:col-span-3 lg:col-span-3">
          <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#737373]">
            Profiles &amp; links
          </p>
          <div className="mt-3 flex flex-col gap-2.5 text-[15px] font-medium text-[#0A0A0A]">
            <a
              href={PORTFOLIO_INFO.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1.5 transition-colors hover:text-[#525252]"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#737373]" />
            </a>
            <a
              href={PORTFOLIO_INFO.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1.5 transition-colors hover:text-[#525252]"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#737373]" />
            </a>
            <a
              href={PORTFOLIO_INFO.links.resume}
              download="Shaik_Imaduddin_Resume.pdf"
              className="inline-flex w-fit items-center gap-1.5 transition-colors hover:text-[#525252]"
            >
              <span>Resume</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#737373]" />
            </a>
          </div>
        </div>

        {/* Column 3: Simple Contact Form */}
        <div
          id="footer-contact-form"
          data-act6-stagger
          className="col-span-4 rounded-[12px] border border-[#0A0A0A]/12 bg-[#0A0A0A]/[0.025] p-5 opacity-0 sm:col-span-6 sm:p-6 lg:col-span-6"
        >
          <p className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#737373]">
            Send a message
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="footer-name"
                  className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#737373]"
                >
                  Name
                </label>
                <input
                  id="footer-name"
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Your name"
                  className="mt-1 w-full border-b border-[#0A0A0A]/20 bg-transparent py-1.5 text-[14px] text-[#0A0A0A] placeholder-[#A3A3A3] outline-none transition-colors focus:border-[#0A0A0A]"
                />
              </div>

              <div>
                <label
                  htmlFor="footer-email"
                  className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#737373]"
                >
                  Email
                </label>
                <input
                  id="footer-email"
                  type="email"
                  required
                  value={formState.email}
                  onChange={(e) => setFormState((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="you@domain.com"
                  className="mt-1 w-full border-b border-[#0A0A0A]/20 bg-transparent py-1.5 text-[14px] text-[#0A0A0A] placeholder-[#A3A3A3] outline-none transition-colors focus:border-[#0A0A0A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="footer-message"
                className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#737373]"
              >
                Message
              </label>
              <textarea
                id="footer-message"
                rows={2}
                required
                value={formState.message}
                onChange={(e) => setFormState((prev) => ({ ...prev, message: e.target.value }))}
                placeholder="Brief overview of what you're building..."
                className="mt-1 w-full resize-none border-b border-[#0A0A0A]/20 bg-transparent py-1.5 text-[14px] text-[#0A0A0A] placeholder-[#A3A3A3] outline-none transition-colors focus:border-[#0A0A0A]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                data-magnetic
                disabled={status === "submitting"}
                className="ss-btn ss-btn--dark disabled:opacity-60"
              >
                <span className="ss-btn__dot" />
                <span className="ss-btn__label">
                  {status === "submitting" ? "Sending..." : "Send message"}
                </span>
                <ArrowRight className="ss-btn__arrow h-4 w-4" />
              </button>

              {status === "success" && (
                <span className="text-[13px] font-medium text-[#0A0A0A]">
                  Message received. Thank you.
                </span>
              )}
            </div>
          </form>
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
            <path d={crescent1} fill="#0A0A0A" />
            <path d={crescent2} fill="#0A0A0A" />
            <path d={sCore} fill="#737373" />
          </svg>
          <p
            className="select-none font-semibold tracking-[-0.045em] text-[#0A0A0A]"
            style={{
              fontSize: "clamp(2.5rem, 6.8vw, 6.25rem)",
              lineHeight: 0.88,
            }}
          >
            {PORTFOLIO_INFO.fullName}
          </p>
        </div>

        <div className="col-span-full space-y-2.5">
          <RegistrationRow count={4} light />
          <div className="flex flex-col justify-between gap-2 text-[13px] font-medium text-[#737373] sm:flex-row sm:items-center">
            <span>{PORTFOLIO_INFO.copyright}</span>
            <span>{PORTFOLIO_INFO.tagline}</span>
          </div>
        </div>
      </div>

      {/* Prevent mobile rubber-band overscroll from exposing black void below the footer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-full -mt-px h-[45vh] bg-[#FFFFFF]"
      />
    </footer>
  );
}
