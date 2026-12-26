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
  /** Short sha of the latest commit on the default branch. */
  hash: string;
  /** Date of that commit, yyyy-mm-dd. */
  dateDisplay: string;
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
    stack: ["rust", "axum", "next.js", "postgresql", "qdrant"],
    language: "Rust",
    status: "building",
    hash: "c8fc25e",
    dateDisplay: "2026-08-02",
    repo: "https://github.com/Sane219/legoOS",
    thread: "#f3b73a",
  },
  {
    slug: "Sane219/kylpup",
    title: "Klypup",
    tagline: "Agentic investment research dashboard.",
    description:
      "Ask a question in plain English and an agentic flow combines market data, news sentiment and SEC filing search into a structured note with cited sources. Multi-tenant, with role-based access control.",
    stack: ["react", "fastapi", "supabase", "pgvector", "agents"],
    language: "JavaScript",
    status: "live",
    hash: "486fa91",
    dateDisplay: "2026-07-02",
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
    stack: ["next.js", "robyn", "hatchet", "supabase", "gemini"],
    language: "TypeScript",
    status: "live",
    hash: "3a6f337",
    dateDisplay: "2026-05-17",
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
    stack: ["rust", "slack api", "github api", "llm"],
    language: "Rust",
    status: "source",
    hash: "5aa137a",
    dateDisplay: "2026-10-03",
    repo: "https://github.com/Sane219/SlackBot",
  },
  {
    slug: "Sane219/lexis-local",
    title: "LexisLocal",
    tagline: "100% offline PDF intelligence for the desktop.",
    description:
      "Ask questions about your PDFs and jump to the page behind each answer. Embedded SurrealDB vector search and a bundled llama.cpp server mean no cloud, API keys or telemetry.",
    stack: ["tauri 2", "rust", "react", "surrealdb", "llama.cpp"],
    language: "TypeScript",
    status: "source",
    hash: "cbef886",
    dateDisplay: "2026-07-11",
    repo: "https://github.com/Sane219/lexis-local",
    thread: "#ef9a62",
  },
  {
    slug: "Sane219/meeting-copilot",
    title: "meeting-copilot",
    tagline: "Local-first agentic copilot for meetings.",
    description:
      "A Chrome extension captures tab audio, faster-whisper transcribes, pyannote separates speakers, and a LangGraph agent extracts decisions and follow-ups. Everything runs on your machine.",
    stack: ["python", "fastapi", "langgraph", "ollama", "next.js"],
    language: "Python",
    status: "source",
    hash: "dd6ed2b",
    dateDisplay: "2026-06-07",
    repo: "https://github.com/Sane219/meeting-copilot",
  },
  {
    slug: "Sane219/ForgeOps",
    title: "ForgeOps",
    tagline: "Internal developer platform with an AI copilot.",
    description:
      "Teams pick a service template and get Dockerfiles, Kubernetes manifests, Helm values, CI pipelines and ArgoCD apps. Early MVP: scanners, metrics and rollouts sit behind provider interfaces with mock adapters.",
    stack: ["nestjs", "next.js", "prisma", "kubernetes", "argocd"],
    language: "TypeScript",
    status: "building",
    hash: "2304a20",
    dateDisplay: "2026-06-01",
    repo: "https://github.com/Sane219/ForgeOps",
  },
  {
    slug: "Sane219/SyntaxAgent",
    title: "SyntaxAgent",
    tagline: "Self-hosted AI reviewer for GitHub pull requests.",
    description:
      "A webhook service that reviews each PR with any OpenAI-compatible LLM. Returns the review, a ready-to-paste fix prompt and a Mermaid diagram of the change.",
    stack: ["python", "fastapi", "vllm", "github webhooks"],
    language: "Python",
    status: "source",
    hash: "3e7cf60",
    dateDisplay: "2026-04-04",
    repo: "https://github.com/Sane219/SyntaxAgent",
  },
  {
    slug: "Sane219/TAXBOT",
    title: "TaxBot 2025",
    tagline: "Indian income tax assistant.",
    description:
      "Calculates tax under the New Tax Regime for FY 2024-25 and 2025-26 across salaried, freelance, business, rental and investor income, with Section 87A rebate logic and PDF reports.",
    stack: ["python", "streamlit", "pandas", "plotly"],
    language: "Python",
    status: "live",
    hash: "e16bc73",
    dateDisplay: "2025-07-09",
    repo: "https://github.com/Sane219/TAXBOT",
    live: "https://taxbot1.streamlit.app/",
  },
  {
    slug: "Sane219/RAD-Knowledge-Assistant",
    title: "RAG Knowledge Assistant",
    tagline: "Grounded answers from your own documents.",
    description:
      "Upload PDF, DOCX or TXT files, search them with FAISS, and get LLM answers that cite their sources.",
    stack: ["python", "faiss", "rag", "streamlit"],
    language: "Python",
    status: "source",
    hash: "0011c52",
    dateDisplay: "2025-08-11",
    repo: "https://github.com/Sane219/RAD-Knowledge-Assistant",
  },
  {
    slug: "Sane219/Ai-Powered-Legal-Summarizer",
    title: "Legal Summarizer",
    tagline: "Summaries and risk flags for legal documents.",
    description:
      "Extractive and abstractive summarization with Legal-BERT and BART, plus clause classification and clause risk levels, in a Streamlit app.",
    stack: ["python", "legal-bert", "bart", "streamlit"],
    language: "Python",
    status: "live",
    hash: "f66f360",
    dateDisplay: "2025-08-30",
    repo: "https://github.com/Sane219/Ai-Powered-Legal-Summarizer",
    live: "https://lawtool.streamlit.app/",
  },
];
