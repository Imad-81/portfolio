"use client";

import { ArrowRight, Mail, MapPin, Phone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { COMPANY_INFO } from "@/src/content/site-data";

export function ContactDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [scope, setScope] = useState("Control & PLC Upgrade");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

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
        aria-label="Start a project inquiry"
        className={`relative z-10 flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto bg-[#08090A] p-7 text-[#F5F5F7] transition-transform duration-500 sm:p-10 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ transitionTimingFunction: "var(--ease-out-expo)" }}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#8FE33C]">
              Project inquiry
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inquiry drawer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#232625] bg-[#0E100F] text-[#F5F5F7] transition-colors hover:border-[#2DA308] hover:bg-[#2DA308]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2 className="mt-6 text-3xl font-semibold tracking-[-0.03em] text-[#F5F5F7] sm:text-4xl">
            Tell us about your plant.
          </h2>
          <p className="mt-3 text-[16px] leading-[1.5] text-[#86868B]">
            Share your scope across panels, PLC, SCADA, drives, or live retrofits. Our Hyderabad engineering desk responds within one business day.
          </p>

          {submitted ? (
            <div className="mt-8 rounded-[4px] border border-[#2DA308]/50 bg-[#0E100F] p-6">
              <p className="text-lg font-semibold text-[#F5F5F7]">
                Brief prepared for Safe and Sure Projects.
              </p>
              <p className="mt-2 text-[15px] leading-[1.5] text-[#A3AAA7]">
                Click below to open this brief directly in your email client, or call our engineering desk at {COMPANY_INFO.phone}.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={`mailto:${COMPANY_INFO.email}?subject=${encodeURIComponent(
                    `Project Inquiry: ${scope}${company ? ` (${company})` : ""}`
                  )}&body=${encodeURIComponent(
                    `Name: ${name}\nCompany: ${company}\nScope: ${scope}\n\n${message}`
                  )}`}
                  className="ss-btn ss-btn--light"
                >
                  <span className="ss-btn__dot" />
                  <span className="ss-btn__label">Send via email</span>
                  <ArrowRight className="ss-btn__arrow h-4 w-4" />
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
                  placeholder="Srihari Rao"
                  className="mt-2 w-full rounded-[2px] border border-[#232625] bg-[#0E100F] px-4 py-3 text-[15px] text-[#F5F5F7] placeholder-[#5E6462] outline-none focus:border-[#2DA308]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#A3AAA7]">
                  Plant / company
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company & site location"
                  className="mt-2 w-full rounded-[2px] border border-[#232625] bg-[#0E100F] px-4 py-3 text-[15px] text-[#F5F5F7] placeholder-[#5E6462] outline-none focus:border-[#2DA308]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#A3AAA7]">
                  Primary system scope
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="mt-2 w-full rounded-[2px] border border-[#232625] bg-[#0E100F] px-4 py-3 text-[15px] text-[#F5F5F7] outline-none focus:border-[#2DA308]"
                >
                  <option>Control & PLC Upgrade</option>
                  <option>IEC Switchgear & MCC / PCC Panels</option>
                  <option>Plant SCADA & CCR Telemetry</option>
                  <option>VFD Drives & Power Quality (APFC)</option>
                  <option>Bulk Port / Rail / Truck Load-Out</option>
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#A3AAA7]">
                  Project notes
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Voltage class, PLC platform, timeline, or cutover constraints..."
                  className="mt-2 w-full resize-none rounded-[2px] border border-[#232625] bg-[#0E100F] px-4 py-3 text-[15px] text-[#F5F5F7] placeholder-[#5E6462] outline-none focus:border-[#2DA308]"
                />
              </div>
              <button type="submit" className="ss-btn ss-btn--light w-full justify-center">
                <span className="ss-btn__dot" />
                <span className="ss-btn__label">Prepare engineering brief</span>
                <ArrowRight className="ss-btn__arrow h-4 w-4" />
              </button>
            </form>
          )}
        </div>

        <div className="mt-10 space-y-3 border-t border-[#161817] pt-6 text-[14px] text-[#A3AAA7]">
          <a href={COMPANY_INFO.phoneHref} className="flex items-center gap-3 hover:text-[#F5F5F7]">
            <Phone className="h-4 w-4 text-[#3DBB12]" />
            <span className="tnum">{COMPANY_INFO.phone}</span>
          </a>
          <a href={COMPANY_INFO.emailHref} className="flex items-center gap-3 hover:text-[#F5F5F7]">
            <Mail className="h-4 w-4 text-[#3DBB12]" />
            <span>{COMPANY_INFO.email}</span>
          </a>
          <a
            href={COMPANY_INFO.gps.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-3 hover:text-[#F5F5F7]"
          >
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#3DBB12]" />
            <span>{COMPANY_INFO.address}</span>
          </a>
        </div>
      </aside>
    </div>
  );
}

