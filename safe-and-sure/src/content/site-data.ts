export interface PartnerLogo {
  name: string;
  src: string;
}

export interface Act4Chapter {
  index: string;
  title: string;
  caption: string;
  start: number;
}

export interface ProjectShowcaseItem {
  id: string;
  index: string;
  title: string;
  description: string;
  meta: string;
  image: string;
  side: "left" | "right";
}

export interface LifecycleStage {
  step: string;
  title: string;
  eyebrow: string;
  summary: string;
  deliverables: string[];
  image: string;
  caption: string;
  side: "left" | "right";
}

export const COMPANY_INFO = {
  legalName: "Safe And Sure Projects Private Limited",
  shortName: "Safe and Sure Projects",
  tagline: "Engineering Intelligent Industrial Automation",
  address: "#16/1/3, Road No. 7, Innovation Park, IDA Nacharam, Hyderabad 500076",
  phone: "+91 99483 33318",
  phoneHref: "tel:+919948333318",
  email: "marketing@safeandsureprojects.com",
  emailHref: "mailto:marketing@safeandsureprojects.com",
  gps: {
    label: "IDA Nacharam, Hyderabad",
    lat: "17.4470° N",
    lng: "78.5607° E",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=17.44697870108657,78.56070647468434",
    embedUrl:
      "https://maps.google.com/maps?q=17.44697870108657,78.56070647468434&hl=en&z=16&output=embed",
  },
  socials: {
    linkedin: "https://www.linkedin.com/company/safe-and-sure-projects/",
    instagram: "https://www.instagram.com/safeandsureppl?igsh=ZnZnbXo0bzI2dnU2",
  },
  copyright: "© 2026 Safe And Sure Projects Private Limited. All rights reserved.",
} as const;

export const HERO_DATA = {
  headline: "Engineering what you never see.",
  support:
    "Electrical power, PLC logic, drives, and plant automation engineered from concept to commissioning for continuous operations.",
  primaryCta: "Start a project",
  secondaryCta: "Scroll to explore",
  videoSrc: "/media/hero-draft.mp4",
  posterSrc: "/media/img/hero-poster.webp",
} as const;

/* Act 2 · Company & 5-Stage Process (strictly company + process, zero client info) */
export const COMPANY_LIFECYCLE = {
  eyebrow: "01  Company & lifecycle",
  headline: "Fourteen years behind plants that never stop.",
  lead: "From our Hyderabad fabrication facility, Safe and Sure engineers electrical power and automation end to end. Designing, building, programming, commissioning, and supporting every system in-house.",
  metrics: [
    { value: "14+", label: "Years of continuous industrial engineering" },
    { value: "05", label: "Integrated execution stages in-house" },
    { value: "24×7", label: "Continuous lifecycle field stewardship" },
    { value: "0 hrs", label: "Production downtime during live plant upgrades" },
  ],
  stages: [
    {
      step: "01",
      title: "Design",
      eyebrow: "Engineering & schematics",
      summary:
        "Every project begins with functional design specifications, electrical load studies, and AutoCAD / EPLAN schematics before a single busbar is cut.",
      deliverables: [
        "Functional design specs",
        "Single-line diagrams",
        "EPLAN schematics",
        "Load studies",
      ],
      image: "/media/img/about-company.webp",
      caption: "Hyderabad electrical engineering & CAD floor",
      side: "left",
    },
    {
      step: "02",
      title: "Build",
      eyebrow: "In-house panel shop",
      summary:
        "Switchgear enclosures, MCCs, and PCCs are fabricated in our own Hyderabad facility to IEC 61439 and IS standards with tinned copper busbars and dielectric verification.",
      deliverables: [
        "In-house fabrication",
        "IEC 61439 & IS",
        "Busbar assembly",
        "Factory acceptance tests",
      ],
      image: "/media/img/panel-manufacturing.webp",
      caption: "In-house switchgear assembly & copper buswork",
      side: "right",
    },
    {
      step: "03",
      title: "Program",
      eyebrow: "Control logic & SCADA",
      summary:
        "Deterministic PLC logic, hot-redundant processor sync, drive parameterization, and clear central control room SCADA mimics engineered in-house.",
      deliverables: [
        "PLC logic",
        "Hot redundancy",
        "Drive parameterization",
        "SCADA mimics",
      ],
      image: "/media/work/plc-panel.webp",
      caption: "Redundant PLC integration & logic testing bay",
      side: "left",
    },
    {
      step: "04",
      title: "Commission",
      eyebrow: "Field cutover & testing",
      summary:
        "Dedicated site engineers verify every I/O loop, safety interlock, and drive ramp on location, executing live cutovers around active plant schedules.",
      deliverables: [
        "Loop calibration",
        "Interlock testing",
        "Live cutovers",
        "Site handover",
      ],
      image: "/media/work/vfd-panel.webp",
      caption: "Variable frequency drive commissioning & load test",
      side: "right",
    },
    {
      step: "05",
      title: "Support",
      eyebrow: "Lifecycle care",
      summary:
        "Preventive diagnostics, spares readiness, system retrofits, and round-the-clock technical support keep commissioned plants running reliably for decades.",
      deliverables: [
        "24×7 response",
        "Preventive audits",
        "Spares & retrofits",
        "Lifecycle care",
      ],
      image: "/media/work/imcc-panel.webp",
      caption: "Continuous-duty intelligent MCC diagnostics",
      side: "left",
    },
  ] satisfies LifecycleStage[],
} as const;

/* Act 3 · Selected Industrial Projects (3 side-by-side horizontal pairs) */
export const PROJECTS_SHOWCASE = {
  eyebrow: "02  Selected projects",
  headline: "Built inside live plants.",
  lead: "Six commissioned electrical and automation systems operating across mining, marine bulk corridors, rail load-out, cement dispatch, and cleanroom pharma.",
  items: [
    {
      id: "nmdc-ocsl",
      index: "01",
      title: "NMDC Ore Crushing & Screening Line",
      description:
        "Live Siemens S7-1512 & optical RIO migration with zero plant stoppage.",
      meta: "Kirandul, Chhattisgarh · 0 hrs downtime",
      image: "/media/projects/case-nmdc-1.webp",
      side: "left",
    },
    {
      id: "sanghi-shiploading",
      index: "02",
      title: "5 MTPA Automated Ship Loading",
      description:
        "Automated captive jetty loading with belt scales and dust suppression DAS.",
      meta: "Sanghi Puram, Gujarat · 30% faster loading",
      image: "/media/projects/case-ship-1.webp",
      side: "right",
    },
    {
      id: "wagon-loading",
      index: "03",
      title: "Automated Rail Rake & Silo Load-Out",
      description:
        "High-precision rail wagon batch weighing with automated chute interlocks.",
      meta: "Multi-Site, India · Audit-grade batching",
      image: "/media/projects/project-wagon.webp",
      side: "left",
    },
    {
      id: "downhill-crushing",
      index: "04",
      title: "11B & 11C Downhill Screening Corridor",
      description:
        "HT/LT MCC refurbishment and regenerative conveyor drive synchronization.",
      meta: "Kirandul & Donimalai · Extended lifecycle",
      image: "/media/projects/panel-mcc.webp",
      side: "right",
    },
    {
      id: "truck-loading",
      index: "05",
      title: "High-Throughput Cement Dispatch",
      description:
        "Automated PLC bagging, weighbridge synchronization, and bag-house control.",
      meta: "Assam & Meghalaya · Gate-to-bay dispatch",
      image: "/media/projects/project-truck.webp",
      side: "left",
    },
    {
      id: "pharma-panels",
      index: "06",
      title: "Cellutech Pharma & IEC Control Panels",
      description:
        "Validation-ready ANFD power-cum-control panels and IEC/IS switchgear.",
      meta: "Gujarat & Hyderabad · IEC factory-tested",
      image: "/media/projects/pharma-automation.webp",
      side: "right",
    },
  ] satisfies ProjectShowcaseItem[],
  portfolio: [
    {
      category: "Replacement and refurbishment",
      projects: [
        { name: "NMDC Screening Plant", site: "Donimalai" },
        { name: "NMDC 11C Downhill and Crushing Plant", site: "Kirandul" },
        { name: "NMDC 11B Downhill and Crushing Plant", site: "Kirandul" },
      ],
    },
    {
      category: "Wagon loading",
      projects: [
        { name: "ESSAE material handling system", site: "Pachwara Mines" },
        { name: "UTCL wagon loading", site: "Nathdwara" },
        { name: "Chettinad Cement wagon loading", site: "Dachimpalli" },
      ],
    },
    {
      category: "Truck loading",
      projects: [
        { name: "Dalmia Cement", site: "Umrangso" },
        { name: "Star Cement", site: "Meghalaya" },
      ],
    },
    {
      category: "Ship loading",
      projects: [{ name: "Adani Cement / Sanghi Cement", site: "Sanghi Puram" }],
    },
    {
      category: "Ship unloading",
      projects: [{ name: "Adani Cement / Sanghi Cement", site: "Navlakhi" }],
    },
    {
      category: "Rapid wagon loading",
      projects: [{ name: "NMDC Screening Plant 3", site: "Kirandul" }],
    },
  ],
} as const;

/* Act 4 · Inside the Plant (reversed silicon-to-ground scroll cinema) */
export const ACT4_DEPTH = {
  eyebrow: "03  Inside the plant",
  headlineLines: ["From silicon", "to full plant."],
  summary:
    "Every continuous-process plant begins as deterministic logic on a single silicon core. Pull back through the backplane, live switchgear bay, and commissioned plant towers.",
  controlCue: "Scroll faster to accelerate · Scroll up to reverse",
  videoSrc: "/media/act4-rev.mp4",
  posterSrc: "/media/img/act4-chip-poster.webp",
  chapters: [
    {
      index: "01",
      title: "Control Silicon",
      caption: "Deterministic PLC logic core and high-speed bus architecture.",
      start: 0.0,
    },
    {
      index: "02",
      title: "Redundant Backplane",
      caption: "Hot-standby I/O corridors and optical fiber synchronization.",
      start: 0.24,
    },
    {
      index: "03",
      title: "Live Plant Floor",
      caption: "Continuous drives, conveyors, and real-time SCADA interlocks.",
      start: 0.48,
    },
    {
      index: "04",
      title: "Plant Superstructure",
      caption: "Heavy-duty loading corridors, steel towers, and live dispatch.",
      start: 0.74,
    },
  ] satisfies Act4Chapter[],
} as const;

/* Act 5 · Technology Partners & Industrial Clients (3 kinetic horizontal strips) */
export const PARTNERS_DATA = {
  eyebrow: "04  Partners & clients",
  headlineLines: ["Trusted by plants", "built to never stop."],
  lead: "Authorized systems integrators and turnkey automation partners for global OEMs and flagship continuous-process operators across India.",
  strips: [
    [
      { name: "Siemens", src: "/media/logos/partner-siemens.webp" },
      { name: "Schneider Electric", src: "/media/logos/partner-se.webp" },
      { name: "Mettler Toledo", src: "/media/logos/partner-mt.webp" },
      { name: "Modutec", src: "/media/logos/partner-modutec.webp" },
      { name: "tor.ai", src: "/media/logos/partner-torai.webp" },
      { name: "NMDC", src: "/media/logos/client-nmdc.webp" },
      { name: "Tata Projects", src: "/media/logos/client-tata.webp" },
    ],
    [
      { name: "JSW", src: "/media/logos/client-jsw.webp" },
      { name: "Dalmia Cement", src: "/media/logos/client-dalmia.webp" },
      { name: "Chettinad Cement", src: "/media/logos/client-chettinad.webp" },
      { name: "Cellutech Pharma", src: "/media/logos/client-cellutech.webp" },
      { name: "ESSAE", src: "/media/logos/client-essae.webp" },
      { name: "Madhucon", src: "/media/logos/client-madhucon.webp" },
      { name: "HEG", src: "/media/logos/client-heg.webp" },
      { name: "Ardee", src: "/media/logos/client-ardee.webp" },
    ],
    [
      { name: "RVR Projects", src: "/media/logos/client-rvr.webp" },
      { name: "MSL", src: "/media/logos/client-msl.webp" },
      { name: "Sibre", src: "/media/logos/client-sibre.webp" },
      { name: "Sanghavi", src: "/media/logos/client-sanghavi.webp" },
      { name: "Clair", src: "/media/logos/client-clair.webp" },
      { name: "Botanic", src: "/media/logos/client-botanic.webp" },
      { name: "Aarav", src: "/media/logos/client-aarav.webp" },
    ],
  ] satisfies PartnerLogo[][],
} as const;
