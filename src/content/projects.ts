export type ProjectStatus = "live" | "building" | "source";

export interface Project {
  /** github repo path e.g. Sane219/meeting-copilot */
  slug: string;
  title: string;
  /** One-line position. Will be the visual lead. */
  tagline: string;
  /** Two-to-three sentence body. */
  description: string;
  /** Tech stack, no more than 5 entries. */
  stack: string[];
  /** Primary language displayed in the meta column. */
  language: string;
  /** live = has a public demo, building = in progress, source = code only. */
  status: ProjectStatus;
  repo: string;
  live?: string;
  /** Set on the four projects that get a scene of their own: the colour of their thread. */
  thread?: string;
}

export const projects: Project[] = [
  {
    slug: "Sane219/legoOS",
    title: "legoOS",
    tagline: "Self-hosted operating system for AI agents.",
    description:
      "Build agents, wire them into visual DAG workflows, connect MCP servers and apps, and ground them in RAG knowledge bases. Rust (Axum) backend, Next.js frontend, and local or cloud LLMs behind one interface.",
    stack: ["Rust", "Axum", "Next.js", "PostgreSQL", "Qdrant"],
    language: "Rust",
    status: "building",
    repo: "https://github.com/Sane219/legoOS",
    thread: "#f3b73a",
  },
  {
    slug: "Sane219/kylpup",
    title: "Klypup",
    tagline: "Agentic investment research dashboard.",
    description:
      "Ask a question in plain English and an agentic flow combines market data, news sentiment and SEC filing search into a structured note with cited sources. Multi-tenant, with role-based access control.",
    stack: ["React", "FastAPI", "Supabase", "pgvector", "LLM agents"],
    language: "JavaScript",
    status: "live",
    repo: "https://github.com/Sane219/kylpup",
    live: "https://kylpup.vercel.app",
    thread: "#f6b794",
  },
  {
    slug: "Sane219/OmniVault",
    title: "OmniVault",
    tagline: "PDFs in, interactive knowledge graphs out.",
    description:
      "Upload a PDF and a Hatchet worker turns it into a navigable knowledge graph with Gemini. Then chat with an assistant that answers from the graph, focused on whichever node you pick.",
    stack: ["Next.js", "Robyn", "Hatchet", "Supabase", "Gemini"],
    language: "TypeScript",
    status: "live",
    repo: "https://github.com/Sane219/OmniVault",
    live: "https://omni-vault-web.vercel.app",
    thread: "#2f7ec8",
  },
  {
    slug: "Sane219/SlackBot",
    title: "SlackBot",
    tagline: "Drafts your Slack status updates; you approve them.",
    description:
      "Local Rust daemon that reads your own Slack and GitHub activity on a schedule and drafts the morning, midday and end-of-day posts. Drafts wait in an inbox for approval unless you turn on auto-send.",
    stack: ["Rust", "Slack API", "GitHub API", "LLM"],
    language: "Rust",
    status: "source",
    repo: "https://github.com/Sane219/SlackBot",
  },
  {
    slug: "Sane219/lexis-local",
    title: "LexisLocal",
    tagline: "100% offline PDF intelligence for the desktop.",
    description:
      "Ask questions about your PDFs and jump to the page behind each answer. Embedded SurrealDB vector search and a bundled llama.cpp server mean no cloud, API keys or telemetry.",
    stack: ["Tauri 2", "Rust", "React", "SurrealDB", "llama.cpp"],
    language: "TypeScript",
    status: "source",
    repo: "https://github.com/Sane219/lexis-local",
    thread: "#ef9a62",
  },
  {
    slug: "Sane219/meeting-copilot",
    title: "meeting-copilot",
    tagline: "Local-first agentic copilot for meetings.",
    description:
      "A Chrome extension captures tab audio, faster-whisper transcribes, pyannote separates speakers, and a LangGraph agent extracts decisions and follow-ups. Everything runs on your machine.",
    stack: ["Python", "FastAPI", "LangGraph", "Ollama", "Next.js"],
    language: "Python",
    status: "source",
    repo: "https://github.com/Sane219/meeting-copilot",
  },
  {
    slug: "Sane219/ForgeOps",
    title: "ForgeOps",
    tagline: "Internal developer platform with an AI copilot.",
    description:
      "Teams pick a service template and get Dockerfiles, Kubernetes manifests, Helm values, CI pipelines and ArgoCD apps. Early MVP: scanners, metrics and rollouts sit behind provider interfaces with mock adapters.",
    stack: ["NestJS", "Next.js", "Prisma", "Kubernetes", "ArgoCD"],
    language: "TypeScript",
    status: "building",
    repo: "https://github.com/Sane219/ForgeOps",
  },
  {
    slug: "Sane219/SyntaxAgent",
    title: "SyntaxAgent",
    tagline: "Self-hosted AI reviewer for GitHub pull requests.",
    description:
      "A webhook service that reviews each PR with any OpenAI-compatible LLM. Returns the review, a ready-to-paste fix prompt and a Mermaid diagram of the change.",
    stack: ["Python", "FastAPI", "vLLM", "GitHub webhooks"],
    language: "Python",
    status: "source",
    repo: "https://github.com/Sane219/SyntaxAgent",
  },
  {
    slug: "Sane219/TAXBOT",
    title: "TaxBot 2025",
    tagline: "Indian income tax assistant.",
    description:
      "Calculates tax under the New Tax Regime for FY 2024-25 and 2025-26 across salaried, freelance, business, rental and investor income, with Section 87A rebate logic and PDF reports.",
    stack: ["Python", "Streamlit", "pandas", "Plotly"],
    language: "Python",
    status: "live",
    repo: "https://github.com/Sane219/TAXBOT",
    live: "https://taxbot1.streamlit.app/",
  },
  {
    slug: "Sane219/RAD-Knowledge-Assistant",
    title: "RAG Knowledge Assistant",
    tagline: "Grounded answers from your own documents.",
    description:
      "Upload PDF, DOCX or TXT files, search them with FAISS, and get LLM answers that cite their sources.",
    stack: ["Python", "FAISS", "RAG", "Streamlit"],
    language: "Python",
    status: "source",
    repo: "https://github.com/Sane219/RAD-Knowledge-Assistant",
  },
  {
    slug: "Sane219/Ai-Powered-Legal-Summarizer",
    title: "Legal Summarizer",
    tagline: "Summaries and risk flags for legal documents.",
    description:
      "Extractive and abstractive summarization with Legal-BERT and BART, plus clause classification and clause risk levels, in a Streamlit app.",
    stack: ["Python", "Legal-BERT", "BART", "Streamlit"],
    language: "Python",
    status: "live",
    repo: "https://github.com/Sane219/Ai-Powered-Legal-Summarizer",
    live: "https://lawtool.streamlit.app/",
  },
];
