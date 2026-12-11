export interface StackItem {
  name: string;
  category: string;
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
  tagline: string;
  description: string;
  meta: string;
  technologies: string[];
  link?: string;
  linkLabel?: string;
  image: string;
  side: "left" | "right";
}

export interface ExperienceStage {
  step: string;
  title: string;
  eyebrow: string;
  summary: string;
  deliverables: string[];
  image: string;
  caption: string;
  side: "left" | "right";
}

export const PORTFOLIO_INFO = {
  shortName: "IMAD",
  fullName: "Shaik Imaduddin",
  roles: ["SOFTWARE ENGINEER", "BUILDER", "TECH LEAD"],
  tagline: "Software Engineer · Builder · Tech Lead",
  location: "Hyderabad, India",
  gps: {
    label: "Hyderabad, India",
    lat: "17.3850° N",
    lng: "78.4867° E",
  },
  links: {
    github: "https://github.com/Imad-81",
    linkedin: "https://linkedin.com",
    resume: "#resume",
  },
  copyright: "© 2026 Shaik Imaduddin. All rights reserved.",
} as const;

export const HERO_DATA = {
  eyebrow: "Shaik Imaduddin · Portfolio",
  headline: "Engineering systems you can feel.",
  support:
    "Software engineer, builder, and tech lead crafting full-stack architectures, applied AI/ML pipelines, and real-time WebGL experiences.",
  primaryCta: "Get in touch",
  secondaryCta: "Scroll to explore",
  videoSrc: "/media/hero-draft.mp4",
  posterSrc: "/media/img/hero-poster.webp",
} as const;

/* Act 2 · Experience & Engineering Craft */
export const COMPANY_LIFECYCLE = {
  eyebrow: "01  Experience & leadership",
  headlineLines: ["Leading teams and", "shipping real systems."],
  lead: "From directing campus engineering organizations to building applied AI/ML pipelines, sub-5ms web platforms, and low-level macOS utilities in Hyderabad.",
  metrics: [
    { value: "03", label: "Engineering & tech leadership roles" },
    { value: "05", label: "Production systems & architectures shipped" },
    { value: "120 FPS", label: "Custom binary-streamed canvas rendering" },
    { value: "<2 ms", label: "Vectorized ML dosing optimization" },
  ],
  stages: [
    {
      step: "01",
      title: "E-Cell",
      eyebrow: "Head of Tech · May 2026 — Present",
      summary:
        "Leading technology initiatives, technical architecture, and development teams across core entrepreneurial platforms.",
      deliverables: [
        "Technical leadership",
        "System architecture",
        "High-reliability web infra",
        "Team mentoring",
      ],
      image: "/media/img/about-company.webp",
      caption: "Campus · Technical Leadership & Platform Architecture",
      side: "left",
    },
    {
      step: "02",
      title: "AIRC Woxsen",
      eyebrow: "AI/ML & Full Stack Intern · May 2026 — Present",
      summary:
        "Research and implementation of AI/ML models coupled with full-stack interfaces and scalable data pipelines.",
      deliverables: [
        "Applied machine learning",
        "Neural architecture pipelines",
        "Full-stack APIs",
        "Inference optimization",
      ],
      image: "/media/work/plc-panel.webp",
      caption: "Hyderabad · Applied AI/ML & Full-Stack Engineering",
      side: "right",
    },
    {
      step: "03",
      title: "Student Council",
      eyebrow: "Co-Tech Lead · Jan 2026 — Mar 2026",
      summary:
        "Co-led technical direction and software operations supporting student body communication and event management systems.",
      deliverables: [
        "Cross-functional delivery",
        "System integration",
        "Event software ops",
        "Workflow modernization",
      ],
      image: "/media/work/vfd-panel.webp",
      caption: "Campus · Software Operations & Event Systems",
      side: "left",
    },
  ] satisfies ExperienceStage[],
} as const;

/* Act 3 · Selected Projects */
export const PROJECTS_SHOWCASE = {
  eyebrow: "02  Selected projects",
  headlineLines: ["Built for", "real-world scale."],
  lead: "Five engineered systems spanning 3D geospatial digital twins, industrial predictive ML, sub-5ms CMS caching, 120 FPS scrollytelling, and Apple Silicon kernel IMU processing.",
  items: [
    {
      id: "geovoxel-3d",
      index: "01",
      title: "GEOVOXEL-3D",
      tagline: "Autonomous 3D cadastre & WebGL spatial digital twin pipeline",
      description:
        "Geospatial intelligence platform transforming 2D land records into 3D volumetric buildings with vertical Bhu-Aadhaar (3D ULPIN) parcel subdivision, a 5-tier height inference engine, and a 60+ FPS WebGL twin rendering 4,600+ structures.",
      meta: "GEOSPATIAL AI / DIGITAL TWIN · 2026",
      technologies: ["Next.js 16", "Three.js", "Python", "Copernicus DEM", "GDAL", "ISO 19152 LADM"],
      link: "https://github.com/Imad-81/SIH-26011",
      linkLabel: "View repository",
      image: "/media/projects/case-nmdc-1.webp",
      side: "left",
    },
    {
      id: "pool-predictive-system",
      index: "02",
      title: "POOL PREDICTIVE OPS",
      tagline: "ML-driven chemical kinetics & automated dosing optimizer",
      description:
        "Industrial predictive maintenance system engineered for collective-use pools in Alicante, Spain under Real Decreto 742/2013. Couples chemical kinetics with XGBoost to compute optimal pump states in vectorized O(n) time (<2ms).",
      meta: "INDUSTRIAL IOT / PREDICTIVE ML · 2026",
      technologies: ["Python", "FastAPI", "React 19", "XGBoost", "PostgreSQL", "Docker"],
      link: "https://github.com/Imad-81/pool-maintenance",
      linkLabel: "View repository",
      image: "/media/projects/pharma-automation.webp",
      side: "right",
    },
    {
      id: "woxsen-japan-centre",
      index: "03",
      title: "WOXSEN JAPAN CENTRE",
      tagline: "Bilingual web platform & sub-5ms in-memory CMS",
      description:
        "Official bilingual web platform and administrative CMS for the Woxsen Japan Centre. Features a dual-layer in-memory caching engine delivering sub-5ms public reads, 0ms admin navigation, Cloudflare R2 storage, and Better Auth sessions.",
      meta: "FULL-STACK / SYSTEMS ARCHITECTURE · 2026",
      technologies: ["Next.js 16", "React 19", "Tailwind CSS v4", "Prisma", "Neon PostgreSQL", "Cloudflare R2"],
      link: "https://github.com/Imad-81/wjc-main",
      linkLabel: "View repository",
      image: "/media/projects/case-ship-1.webp",
      side: "left",
    },
    {
      id: "ecell-scrollytelling",
      index: "04",
      title: "E-CELL SCROLLYTELLING",
      tagline: "Sub-frame 120 FPS canvas streaming & venture portal",
      description:
        "Cinematic 120 FPS scrollytelling web platform spanning 1,262 virtual timeline frames. Engineered with a custom binary-pack streaming demuxer, directional predictive preloader, Hermite interpolation, and procedural Web Audio synthesizer.",
      meta: "CREATIVE ENGINEERING / GRAPHICS · 2026",
      technologies: ["Next.js 16", "HTML5 Canvas", "Convex", "TypeScript", "Cloudflare R2", "Web Audio API"],
      link: "https://github.com/Imad-81/ecell-website",
      linkLabel: "View repository",
      image: "/media/projects/project-wagon.webp",
      side: "right",
    },
    {
      id: "mac-tap-detector",
      index: "05",
      title: "CHASSIS TAP DETECTOR",
      tagline: "Hardware IMU sensor tapping on Apple Silicon logic boards",
      description:
        "Low-level Swift macOS systems utility interfacing directly with Apple Silicon's Bosch BMI286 MEMS 6-axis IMU via AppleSPUHIDDevice at 800 Hz, implementing transient jerk filtering and DC gravity blocking without root privileges.",
      meta: "SYSTEMS & HARDWARE / MACOS KERNEL · 2026",
      technologies: ["Swift 6", "macOS IOKit", "Apple SPU HID", "Signal Processing", "ANSI TUI"],
      link: "https://github.com/Imad-81/mac_tap_detector",
      linkLabel: "View repository",
      image: "/media/projects/panel-mcc.webp",
      side: "left",
    },
  ] satisfies ProjectShowcaseItem[],
  portfolio: [
    {
      category: "AI, ML & Geospatial",
      projects: [
        { name: "XGBoost & Chemical Kinetics Forecasting", site: "Vectorized O(n) <2ms" },
        { name: "Copernicus DEM & GDAL Height Inference", site: "4,600+ 3D structures" },
        { name: "ISO 19152 LADM Vertical Cadastre", site: "3D ULPIN subdivision" },
      ],
    },
    {
      category: "Graphics & Creative Engineering",
      projects: [
        { name: "Binary-Pack Streaming Demuxer", site: "1,262 frames @ 120 FPS" },
        { name: "Three.js & Custom GLSL Shaders", site: "Navier-Stokes & Jelly WebGL" },
        { name: "Procedural Web Audio Synthesizer", site: "Zero-asset audio engine" },
      ],
    },
    {
      category: "Full-Stack & Systems",
      projects: [
        { name: "Dual-Layer In-Memory CMS Cache", site: "Sub-5ms public reads" },
        { name: "AppleSPUHIDDevice 800 Hz IMU Driver", site: "Swift 6 · macOS IOKit" },
        { name: "Next.js 16 · FastAPI · Neon · Convex", site: "End-to-end production" },
      ],
    },
  ],
} as const;

/* Act 4 · Systems Depth (Silicon to Full Stack scroll cinema) */
export const ACT4_DEPTH = {
  eyebrow: "03  Systems depth",
  headlineLines: ["From silicon", "to full stack."],
  summary:
    "Every product begins at the hardware boundary—from 800 Hz Apple Silicon IMU registers and deterministic ML kernels to 120 FPS shaders and globally cached web platforms.",
  controlCue: "Scroll faster to accelerate · Scroll up to reverse",
  videoSrc: "/media/act4-rev.mp4",
  posterSrc: "/media/img/act4-chip-poster.webp",
  chapters: [
    {
      index: "01",
      title: "Hardware & Kernel",
      caption: "AppleSPUHIDDevice 800 Hz IMU telemetry and transient signal filtering.",
      start: 0.0,
    },
    {
      index: "02",
      title: "Inference & Kinetics",
      caption: "Vectorized O(n) optimization and XGBoost degradation forecasting.",
      start: 0.24,
    },
    {
      index: "03",
      title: "Real-Time Graphics",
      caption: "60+ FPS WebGL twins, Navier-Stokes shaders, and 120 FPS canvas streams.",
      start: 0.48,
    },
    {
      index: "04",
      title: "Production Systems",
      caption: "Sub-5ms cached platforms, cryptographic sessions, and cloud delivery.",
      start: 0.74,
    },
  ] satisfies Act4Chapter[],
} as const;

/* Act 5 · Core Stack & Engineering Capabilities (3 kinetic horizontal strips) */
export const PARTNERS_DATA = {
  eyebrow: "04  Stack & capabilities",
  headlineLines: ["Tools chosen for", "speed and precision."],
  lead: "A focused engineering toolkit spanning modern TypeScript & React architectures, WebGL shaders, Python ML pipelines, and low-level systems programming.",
  strips: [
    [
      { name: "Next.js 16", category: "Framework" },
      { name: "React 19", category: "UI Runtime" },
      { name: "TypeScript", category: "Language" },
      { name: "Three.js", category: "3D / WebGL" },
      { name: "GLSL Shaders", category: "GPU Compute" },
      { name: "GSAP & Lenis", category: "Choreography" },
      { name: "Tailwind CSS v4", category: "Styling" },
    ],
    [
      { name: "Python", category: "ML & Backend" },
      { name: "FastAPI", category: "API Engine" },
      { name: "XGBoost", category: "Predictive ML" },
      { name: "Copernicus DEM", category: "Geospatial" },
      { name: "GDAL", category: "Spatial GIS" },
      { name: "PostgreSQL", category: "Database" },
      { name: "Prisma ORM", category: "Data Layer" },
    ],
    [
      { name: "Swift 6", category: "Systems" },
      { name: "macOS IOKit", category: "Hardware HID" },
      { name: "Convex", category: "Realtime Sync" },
      { name: "Cloudflare R2", category: "Edge Storage" },
      { name: "Docker", category: "Containers" },
      { name: "Web Audio API", category: "Synthesis" },
      { name: "HTML5 Canvas", category: "120 FPS Render" },
    ],
  ] satisfies StackItem[][],
} as const;
