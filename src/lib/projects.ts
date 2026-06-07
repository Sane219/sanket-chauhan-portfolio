export type ProjectStatus = "shipping" | "building" | "archived";

export interface Project {
  /** github repo path e.g. Sane219/meeting-copilot */
  slug: string;
  title: string;
  /** One-line position. Will be the visual lead. */
  tagline: string;
  /** Two-to-three sentence body. Fits in 6 lines max. */
  description: string;
  /** Tech stack — no more than 5 entries. */
  stack: string[];
  /** Primary language displayed in the meta column. */
  language: { name: string; color: string };
  status: ProjectStatus;
  /** Visual only — derived locally. */
  hash: string;
  /** ISO date for the latest commit surfaced by the API. */
  date: string;
  /** ISO yyyy-mm-dd for display in git log. */
  dateDisplay: string;
  repo: string;
  live?: string;
  /** Whether the project is "headline" — wider card in the grid. */
  featured?: boolean;
}

export const projects: Project[] = [
  {
    slug: "Sane219/meeting-copilot",
    title: "meeting-copilot",
    tagline: "Local-first agentic copilot for meetings.",
    description:
      "Captures mic + system audio, transcribes with faster-whisper, diarizes with pyannote, and runs a tool-using phi-4-mini agent on a RAG index of prior meetings. Fully local via Ollama; no meeting data leaves the machine.",
    stack: ["python", "faster-whisper", "pyannote", "ollama", "rag"],
    language: { name: "Python", color: "#ffb454" },
    status: "building",
    hash: "a7f1c3d",
    date: "2026-06",
    dateDisplay: "2026-06-04",
    repo: "https://github.com/Sane219/meeting-copilot",
    featured: true,
  },
  {
    slug: "Sane219/ForgeOps",
    title: "ForgeOps",
    tagline: "Opinionated platform toolkit for shipping to Kubernetes.",
    description:
      "Reusable Kustomize overlays, ArgoCD application sets, and a Robyn-based admission webhook that enforces a shipping label policy on PRs. Built to cut new-service lead time from days to one PR.",
    stack: ["kubernetes", "argo", "kustomize", "robyn", "edgedb"],
    language: { name: "Python", color: "#ffb454" },
    status: "shipping",
    hash: "9d2e8b4",
    date: "2026-04",
    dateDisplay: "2026-04-22",
    repo: "https://github.com/Sane219/ForgeOps",
  },
  {
    slug: "Sane219/SyntaxAgent",
    title: "SyntaxAgent",
    tagline: "Codebase-aware agent that ships patches, not suggestions.",
    description:
      "Reads your repo, builds a tree-sitter index of the call graph, and proposes a unified diff that respects existing abstractions. Built on top of LangGraph with cost-bounded tool routing.",
    stack: ["python", "tree-sitter", "langgraph", "ollama"],
    language: { name: "Python", color: "#ffb454" },
    status: "shipping",
    hash: "4b8a0f1",
    date: "2026-03",
    dateDisplay: "2026-03-15",
    repo: "https://github.com/Sane219/SyntaxAgent",
  },
  {
    slug: "Sane219/OmniVault",
    title: "OmniVault",
    tagline: "Self-hosted secrets manager with hardware key attestation.",
    description:
      "AES-256-GCM vault sealed by a FIDO2 resident key. Reads/writes the encrypted store over a gRPC API and ships a tauri-based operator console for desktop use.",
    stack: ["rust", "tauri", "grpc", "fido2"],
    language: { name: "Rust", color: "#f74e00" },
    status: "building",
    hash: "2c1f7e9",
    date: "2026-02",
    dateDisplay: "2026-02-19",
    repo: "https://github.com/Sane219/OmniVault",
  },
  {
    slug: "Sane219/RAD-Knowledge-Assistant",
    title: "RAD",
    tagline: "Retrieval-augmented knowledge assistant for ops docs.",
    description:
      "Indexes a Confluence/Notion dump into a FAISS store, ranks with sentence-transformers, and answers with a BART model served behind a FastAPI. Skips hallucination with answer-evidence span validation.",
    stack: ["python", "fastapi", "faiss", "bart", "rag"],
    language: { name: "Python", color: "#ffb454" },
    status: "shipping",
    hash: "6e3c2a5",
    date: "2025-11",
    dateDisplay: "2025-11-08",
    repo: "https://github.com/Sane219/RAD-Knowledge-Assistant",
  },
  {
    slug: "Sane219/Ai-Powered-Legal-Summarizer",
    title: "Legal-Summarizer",
    tagline: "Long-context summarization of legal briefs and contracts.",
    description:
      "Custom dataset of 12k filings used to fine-tune Legal-BERT and a BART head. Streamlit front-end with PDF upload, span-level citations, and a fact-check layer that flags unsupported claims.",
    stack: ["python", "legal-bert", "bart", "spacy", "streamlit"],
    language: { name: "Python", color: "#ffb454" },
    status: "shipping",
    hash: "0f5d8b2",
    date: "2025-09",
    dateDisplay: "2025-09-21",
    repo: "https://github.com/Sane219/Ai-Powered-Legal-Summarizer",
  },
  {
    slug: "Sane219/NutriBot",
    title: "NutriBot",
    tagline: "Conversational diet planner grounded in a real food graph.",
    description:
      "Chat interface that turns a goal + dietary constraints into a 7-day plan, grounded in a FDC-derived food graph. Uses a LangGraph tool router to keep the model honest about calories and macros.",
    stack: ["python", "langgraph", "rag", "streamlit"],
    language: { name: "Python", color: "#ffb454" },
    status: "archived",
    hash: "3a8b1c4",
    date: "2025-06",
    dateDisplay: "2025-06-14",
    repo: "https://github.com/Sane219/NutriBot",
  },
  {
    slug: "Sane219/ATS-resume",
    title: "ats-resume",
    tagline: "Resume parser + scorer that mirrors an ATS pipeline.",
    description:
      "Parses a PDF resume into a structured JSON, scores it against a job description using TF-IDF + span overlap, and surfaces a redline of the gaps. Saves the cost of a paid review pass.",
    stack: ["python", "spacy", "streamlit", "docker"],
    language: { name: "Python", color: "#ffb454" },
    status: "archived",
    hash: "5c0a9d2",
    date: "2025-04",
    dateDisplay: "2025-04-02",
    repo: "https://github.com/Sane219/ATS-resume",
  },
];
