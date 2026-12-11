"use client";

import { ArrowRight, Check, Copy, ExternalLink, MapPin, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PORTFOLIO_INFO } from "@/src/content/site-data";

export function ContactDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [scope, setScope] = useState("Full-Stack Architecture");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const formattedBrief = `Project Inquiry for ${PORTFOLIO_INFO.fullName}\nName: ${name}\nOrganization: ${organization || "N/A"}\nScope: ${scope}\n\n${message}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedBrief);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-[90] flex justify-end transition-opacity duration-300 ${
        open ? "visible pointer-events-auto opacity-100" : "invisible pointer-events-none opacity-0"
      }`}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-[#000000]/75 ${open ? "backdrop-blur-sm" : ""}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Start a conversation"
        className={`relative z-10 flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto bg-[#08090A] p-7 text-[#F5F5F7] transition-transform duration-500 sm:p-10 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ transitionTimingFunction: "var(--ease-out-expo)" }}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#A3A3A3]">
              Get in touch
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close contact drawer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#262626] bg-[#121212] text-[#FFFFFF] transition-colors hover:border-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2 className="mt-6 text-3xl font-semibold tracking-[-0.03em] text-[#F5F5F7] sm:text-4xl">
            Have something interesting in mind?
          </h2>
          <p className="mt-3 text-[16px] leading-[1.5] text-[#86868B]">
            Reach out for engineering collaborations, full-stack &amp; WebGL builds, applied AI/ML systems, or technical leadership roles.
          </p>

          {submitted ? (
            <div className="mt-8 rounded-[4px] border border-[#FFFFFF]/25 bg-[#121212] p-6">
              <p className="text-lg font-semibold text-[#FFFFFF]">
                Brief prepared for {PORTFOLIO_INFO.fullName}.
              </p>
              <p className="mt-2 text-[15px] leading-[1.5] text-[#A3A3A3]">
                Copy your brief below and reach out directly via GitHub or LinkedIn.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="ss-btn ss-btn--light"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#0A0A0A]" />
                  ) : (
                    <Copy className="h-4 w-4 text-[#0A0A0A]" />
                  )}
                  <span className="ss-btn__label">
                    {copied ? "Copied brief" : "Copy brief"}
                  </span>
                </button>
                <a
                  href={PORTFOLIO_INFO.links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ss-btn ss-btn--dark"
                >
                  <span className="ss-btn__label">Open LinkedIn</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="ss-btn ss-btn--dark"
                >
                  <span className="ss-btn__label">Edit details</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label className="block text-[13px] font-medium text-[#A3AAA7]">
                  Your name
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="mt-2 w-full rounded-[2px] border border-[#262626] bg-[#121212] px-4 py-3 text-[15px] text-[#FFFFFF] placeholder-[#737373] outline-none focus:border-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#A3AAA7]">
                  Team / organization
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Company, lab, or project"
                  className="mt-2 w-full rounded-[2px] border border-[#262626] bg-[#121212] px-4 py-3 text-[15px] text-[#FFFFFF] placeholder-[#737373] outline-none focus:border-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#A3AAA7]">
                  Primary focus
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="mt-2 w-full rounded-[2px] border border-[#262626] bg-[#121212] px-4 py-3 text-[15px] text-[#FFFFFF] outline-none focus:border-[#FFFFFF]"
                >
                  <option>Full-Stack Architecture</option>
                  <option>Applied AI / ML Pipeline</option>
                  <option>WebGL &amp; Creative Engineering</option>
                  <option>Systems &amp; Technical Leadership</option>
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#A3AAA7]">
                  Message
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Project scope, timeline, or collaboration details..."
                  className="mt-2 w-full resize-none rounded-[2px] border border-[#262626] bg-[#121212] px-4 py-3 text-[15px] text-[#FFFFFF] placeholder-[#737373] outline-none focus:border-[#FFFFFF]"
                />
              </div>
              <button type="submit" className="ss-btn ss-btn--light w-full justify-center">
                <span className="ss-btn__dot" />
                <span className="ss-btn__label">Prepare brief</span>
                <ArrowRight className="ss-btn__arrow h-4 w-4" />
              </button>
            </form>
          )}
        </div>

        <div className="mt-10 space-y-3 border-t border-[#161817] pt-6 text-[14px] text-[#A3AAA7]">
          <a
            href={PORTFOLIO_INFO.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between hover:text-[#F5F5F7]"
          >
            <span>GitHub — @Imad-81</span>
            <ExternalLink className="h-4 w-4 text-[#FFFFFF]" />
          </a>
          <a
            href={PORTFOLIO_INFO.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between hover:text-[#FFFFFF]"
          >
            <span>LinkedIn — {PORTFOLIO_INFO.fullName}</span>
            <ExternalLink className="h-4 w-4 text-[#FFFFFF]" />
          </a>
          <div className="flex items-center gap-3 text-[#737373]">
            <MapPin className="h-4 w-4 text-[#FFFFFF]" />
            <span>
              {PORTFOLIO_INFO.location} · {PORTFOLIO_INFO.gps.lat} · {PORTFOLIO_INFO.gps.lng}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
