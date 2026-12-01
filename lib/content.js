// Everything the site says lives here. Edit this file to change the words.

export const links = {
  linkedin: "https://www.linkedin.com/in/michael-bender-mikethemerchant/",
  youtube: "https://www.youtube.com/@mikethemerchant",
  github: "https://github.com/mikethemerchant",
};

export const nav = [
  { href: "#work", label: "Work" },
  { href: "#projects", label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#contact", label: "Contact" },
];

export const hero = {
  kicker: "Manufacturing Systems Architect",
  title: ["Plant floor", "to top floor."],
  lead:
    "I'm Mike Bender. I connect ERP, MES and the plant floor through a Unified Namespace, so every system reads from one live picture of the factory.",
};

export const stats = [
  { value: "25 yrs", label: "building software for manufacturers" },
  { value: "36 → 9", label: "days of factory lead time, with FIFO scheduling" },
  { value: "25 → 65%", label: "kit on-time delivery to the shop floor" },
  { value: "$300K", label: "a year saved by one bank integration" },
];

export const capabilities = [
  {
    code: "01",
    title: "ERP",
    body: "Dynamics 365, SAP S/4 and Macola. Fit-gap, design review, change control and the integrations around them.",
  },
  {
    code: "02",
    title: "MES & plant floor",
    body: "Shop-floor apps, traceability, and equipment monitoring, built alongside lean work like Kaizen and one-piece flow.",
  },
  {
    code: "03",
    title: "UNS & integration",
    body: "MQTT and ISA-95 in a Unified Namespace. One live source of truth instead of fragile point-to-point links. HiveMQ certified.",
  },
  {
    code: "04",
    title: "Delivery",
    body: "Azure DevOps CI/CD, test automation with Tosca and RSAT, and AI that lowers the load without replacing judgment.",
  },
];

export const projects = [
  {
    title: "The Documentation Flywheel",
    body: "The expert never writes anything. A meeting they were already having gets recorded, AI drafts the records and diagrams, a human approves, and CI publishes.",
    tags: ["AI", "Docs as code", "CI/CD"],
    image: "/projects/flywheel.png",
    repo: "https://github.com/mikethemerchant/documentation-flywheel",
    video: "https://www.youtube.com/watch?v=F-tbSyqRUc8",
  },
  {
    title: "Legacy modernization with Azure DevOps",
    body: "No source control, manual builds, high stakes. Git and PR policies, pipelines with approval gates and fast rollback, without a rewrite.",
    tags: ["Azure DevOps", "CI/CD", "Legacy"],
    image: "/projects/legacy-modernization.png",
    repo: "https://github.com/mikethemerchant/legacy-modernization-azure-devops/blob/master/README.md",
    video: "https://www.youtube.com/watch?v=0Tz0Gc5Js4M",
  },
  {
    title: "AI-assisted DevOps platform",
    body: "A reference platform for the long tail of internal apps: API-first .NET 8 and React, gated pipelines, and DevOps triage with a local RAG model.",
    tags: [".NET", "Local LLM", "Governance"],
    image: "/projects/ai-agent.png",
    repo: "https://github.com/mikethemerchant/FullStackAiPlatform",
    video: "https://www.youtube.com/watch?v=Xo6qMjg7wek",
  },
  {
    title: "Enterprise systems roadmap",
    body: "Modernization fails before the first line of code. Systems of record, end-to-end process maps, risk-based planning, and buy versus build.",
    tags: ["Architecture", "Strategy", "Risk"],
    image: "/projects/roadmap.png",
    repo: "https://github.com/mikethemerchant/enterprise-systems-strategy-roadmap/tree/master",
  },
];

export const experience = [
  {
    role: "ERP Analyst 3",
    org: "Woodgrain",
    when: "Jan 2025 – Present",
    note: "Led the technical integration of an acquired plant, from network and Azure migration to reimaging, with zero business disruption. Brought Tricentis Tosca test automation into SAP S/4.",
  },
  {
    role: "Senior System Analyst",
    org: "JELD-WEN (plant acquired by Woodgrain)",
    when: "May 2024 – Jan 2025",
    note: "Roadmap to replace legacy systems. Source control in Azure DevOps. Supported 31 Access and 21 SQL Server databases.",
  },
  {
    role: "IT Director of ERP Business Processes",
    org: "Spartronics",
    when: "Jan 2021 – Feb 2024",
    note: "Dynamics 365 Finance & Supply Chain across sites: design review, fit-gap, change control from RapidValue into Azure DevOps, RSAT regression testing.",
  },
  {
    role: "Director of Supply Chain & Programming",
    org: "Primus Technologies",
    when: "Dec 2019 – Jan 2021",
    note: "$500K reclaimed from excess inventory. Material shorts cut from 34M to 13M in a year.",
  },
  {
    role: "IT Manager of Software",
    org: "Primus Technologies",
    when: "Jan 2015 – Dec 2019",
    note: "Agile for the dev team, 3D AOI and SPI machines on the line, and a JP Morgan bank integration worth $300K a year.",
  },
  {
    role: "Senior Programmer Analyst",
    org: "Primus Technologies",
    when: "Aug 2010 – Jan 2015",
    note: "C# and SQL Server shop-floor apps: serial tracking, humidity and oven monitoring, inventory integration with Macola.",
  },
  {
    role: "Where it started",
    org: "AS/400, consulting, Primus, Herley (Dynamics AX)",
    when: "2001 – 2010",
  },
];

export const testimonials = [
  {
    quote: "Phenomenal! Superman.",
    name: "Chris Sullivan",
    title: "CEO and President, PRIMUS Technologies",
    image: "/people/chris.jpg",
  },
  {
    quote: "Mike, you are a man of action.",
    name: "Takeshi Iwata",
    title: "President / CEO, Shingijutsu Global",
    image: "/people/iwata.jpg",
  },
  {
    quote: "Michael Bender is the best boss I've ever had.",
    name: "Andrew Schlachter",
    title: "Senior Programmer Analyst, Spartronics",
    image: "/people/andrew.jpg",
  },
];
