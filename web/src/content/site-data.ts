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
  tags: string;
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
    linkedin: "https://www.linkedin.com/in/shaikimad/",
    resume: "/Shaik_Imaduddin_Resume.pdf",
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
} as const;

/* Act 2 · Experience & Engineering Craft */
export const COMPANY_LIFECYCLE = {
  eyebrow: "01  Experience & leadership",
  headlineLines: ["Leading teams and", "shipping real systems."],
  lead: "From directing campus engineering organizations to building applied AI/ML pipelines, sub-5ms web platforms, and low-level macOS utilities in Hyderabad.",
  metrics: [
    { value: "04", label: "Engineering & tech leadership roles" },
    { value: "40+", label: "Distinct personal & team projects shipped" },
    { value: "<2 ms", label: "Real-time ML inference latency" },
  ],
  stages: [
    {
      step: "01",
      title: "Woxsen Japan Center",
      eyebrow: "Tech Lead · June 2026 — Present",
      summary:
        "Leading technical architecture and full-stack engineering for the official bilingual web platform, sub-5ms in-memory CMS, and digital operations.",
      deliverables: [
        "Technical leadership",
        "Sub-5ms caching architecture",
        "Bilingual CMS & auth",
        "Cloudflare R2 & Neon",
      ],
      image: "/media/experience/woxsen-japan-center.webp",
      caption: "Hyderabad · Tech Lead & Platform Architecture",
      side: "left",
    },
    {
      step: "02",
      title: "Entrepreneurship Cell",
      eyebrow: "Head of Tech · May 2026 — Present",
      summary:
        "Leading technology initiatives, technical architecture, and development teams across core entrepreneurial platforms.",
      deliverables: [
        "Technical leadership",
        "System architecture",
        "High-reliability web infra",
        "Team mentoring",
      ],
      image: "/media/experience/e-cell.webp",
      caption: "Campus · Technical Leadership & Platform Architecture",
      side: "right",
    },
    {
      step: "03",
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
      image: "/media/experience/airc-woxsen.webp",
      caption: "Hyderabad · Applied AI/ML & Full-Stack Engineering",
      side: "left",
    },
    {
      step: "04",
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
      image: "/media/experience/student-council.webp",
      caption: "Campus · Software Operations & Event Systems",
      side: "right",
    },
  ] satisfies ExperienceStage[],
} as const;

/* Act 3 · Selected Projects */
export const PROJECTS_SHOWCASE = {
  eyebrow: "02  Selected projects",
  headlineLines: ["Built for", "real-world scale."],
  lead: "Six engineered systems spanning 3D geospatial digital twins, deterministic AI career intelligence, sub-5ms CMS caching, internship readiness operating systems, multi-LLM orchestration with semantic memory, and quantitative ML trading research.",
  items: [
    {
      id: "geovoxel-3d",
      index: "01",
      title: "GEOVOXEL-3D",
      tags: "GEOSPATIAL AI • WEBGL • DIGITAL TWIN",
      tagline: "Autonomous 3D cadastre & WebGL spatial digital twin pipeline",
      description:
        "Geospatial intelligence platform transforming 2D land records into 3D volumetric buildings with vertical Bhu-Aadhaar (3D ULPIN) parcel subdivision, a 5-tier height inference engine, and a 60+ FPS WebGL twin rendering 4,600+ structures.",
      meta: "GEOSPATIAL AI / DIGITAL TWIN · 2026",
      technologies: ["Next.js 16", "Three.js", "Python", "Copernicus DEM", "GDAL", "ISO 19152 LADM"],
      link: "https://github.com/Imad-81/SIH-26011",
      linkLabel: "View repository",
      image: "/media/projects/geovoxel-3d.webp",
      side: "left",
    },
    {
      id: "edunex",
      index: "02",
      title: "EDUNEX",
      tags: "EDTECH AI • NEXT.JS • CONVEX",
      tagline: "Deterministic India-specific AI career intelligence platform",
      description:
        "Career intelligence platform for Indian students from Class 9 through postgraduate level. Combines Groq-hosted LLaMA profile extraction and explanations with a transparent TypeScript SIS scoring engine, eligibility-aware scholarship matching, olympiad discovery, and what-if simulations.",
      meta: "EDTECH AI / DETERMINISTIC SCORING · 2026",
      technologies: ["Next.js 16", "React 19", "TypeScript", "Convex", "Clerk", "Groq LLaMA"],
      link: "https://sip-edunex.vercel.app",
      linkLabel: "Visit live app",
      image: "/media/projects/edunex.webp",
      side: "right",
    },
    {
      id: "woxsen-japan-centre",
      index: "03",
      title: "WOXSEN JAPAN CENTRE",
      tags: "BILINGUAL CMS • SUB-5MS CACHE • NEXT.JS",
      tagline: "Bilingual web platform & sub-5ms in-memory CMS",
      description:
        "Official bilingual web platform and administrative CMS for the Woxsen Japan Centre. Features a dual-layer in-memory caching engine delivering sub-5ms public reads, 0ms admin navigation, Cloudflare R2 storage, and Better Auth sessions.",
      meta: "FULL-STACK / SYSTEMS ARCHITECTURE · 2026",
      technologies: ["Next.js 16", "React 19", "Tailwind CSS v4", "Prisma", "Neon PostgreSQL", "Cloudflare R2"],
      link: "https://github.com/Imad-81/wjc-main",
      linkLabel: "View repository",
      image: "/media/projects/woxsen-japan-centre.webp",
      side: "left",
    },
    {
      id: "internedge",
      index: "04",
      title: "INTERNEDGE",
      tags: "CAREER OS • AI INTERVIEWS • PRISMA",
      tagline: "AI-powered internship readiness & career operating system",
      description:
        "End-to-end career operating system built on a deterministic-first, AI-enriched architecture. Unifies ATS resume diagnostics, transparent TypeScript internship match scoring, Kanban application pipelines, adaptive learning roadmaps, 4-track AI mock interviews, and automated public portfolios.",
      meta: "FULL-STACK AI / CAREER OS · 2026",
      technologies: ["Next.js 15", "React 19", "TypeScript", "Prisma 7", "Neon PostgreSQL", "BetterAuth", "Groq AI"],
      link: "https://github.com/Mihirkalway2005/InternEdge",
      linkLabel: "View repository",
      image: "/media/projects/internedge.webp",
      side: "right",
    },
    {
      id: "chai",
      index: "05",
      title: "CHAI",
      tags: "MULTI-LLM • SEMANTIC MEMORY • PYTHON",
      tagline: "Multi-LLM engineering cockpit with semantic & episodic memory",
      description:
        "Autonomous AI assistant and engineering cockpit featuring a tiered local multi-LLM pipeline (Ollama Qwen 3.5 2B/4B + headless agentic runner), SQLModel/SQLite WAL database, <150ms pronoun & context resolution, episodic session summarization, durable long-term fact retrieval, Faster-Whisper voice STT, and a Next.js PWA + Telegram bot.",
      meta: "MULTI-LLM / SEMANTIC MEMORY · 2026",
      technologies: ["Python", "Ollama (Qwen 3.5)", "SQLModel / SQLite", "Next.js 16", "Faster-Whisper", "aiohttp"],
      link: "https://github.com/Imad-81/chai",
      linkLabel: "View repository",
      image: "/media/projects/chai.webp",
      side: "left",
    },
    {
      id: "trading-algorithm-ml",
      index: "06",
      title: "QUANTITATIVE TRADING ML",
      tags: "QUANTITATIVE ML • PYTORCH • NSE",
      tagline: "Unsupervised regime conditioning & autonomous NSE execution",
      description:
        "Quantitative research laboratory and autonomous execution engine across 370,000+ Upstox 30m/60m candles for NSE equities and index futures. Combines Bidirectional LSTM probability filtering, XGBoost regressors, GMM/HMM latent state filtering, deep autoencoder novelty detection, and SHAP attribution.",
      meta: "QUANTITATIVE ML / ALGORITHMIC TRADING · 2026",
      technologies: ["Python", "PyTorch", "XGBoost", "HMM / GMM", "SHAP", "Upstox API v2", "Docker"],
      link: "https://github.com/Imad-81/TradingAlgorithm",
      linkLabel: "View repository",
      image: "/media/projects/trading-research.webp",
      side: "right",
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

/* Act 4 · Core Stack & Engineering Capabilities (3 kinetic horizontal strips) */
export const PARTNERS_DATA = {
  eyebrow: "03  Stack & capabilities",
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
