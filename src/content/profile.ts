export const profile = {
  name: "Sanket Chauhan",
  role: "AI Engineer",
  employer: "Codeacious",
  place: "Ghaziabad, India",
  email: "sanketchauhan0987@gmail.com",
  github: "https://github.com/Sane219",
  linkedin: "https://www.linkedin.com/in/sanket-chauhan-2b8511285",
  leetcode: "https://leetcode.com/u/Sanket6766/",
  resume: `${import.meta.env.BASE_URL}Sanket_Chauhan_Resume.pdf`,
  education: {
    degree: "B.Tech, Artificial Intelligence and Data Science",
    school: "Maharaja Agrasen Institute of Technology, Delhi",
    years: "2022 to 2026",
    gpa: "8.2 / 10",
  },
} as const;

export interface Job {
  org: string;
  role: string;
  from: string;
  to: string;
  points: string[];
  links?: { label: string; href: string }[];
}

export const jobs: Job[] = [
  {
    org: "Codeacious",
    role: "AI Engineer",
    from: "Jan 2026",
    to: "now",
    points: [
      "Build Coot AI, a private AI workforce that runs on your own Mac or Linux machine: agents, chat, voice and local models in one desktop app.",
      "Trained and released open models for it on Hugging Face: Coot Scribe (0.8B) cleans up dictation, and Coot Nano (2B) calls tools.",
      "Built the voice mode, which runs on the device from microphone to spoken reply. In our benchmark the first audio came in about 0.6 seconds.",
      "Tuned self-hosted inference so one 16 GB GPU serves a 35B model with a 262K context to five users at 148 tokens a second in total.",
      "Built agent teams that plan a task, split it up and work in parallel, and dashboards generated from a spreadsheet or a database.",
      "Split model inference out of the application layer: p95 API response time fell by about 45%. Moving from venv to uv made Docker builds about 65% faster.",
      "Run services on AWS-hosted Kubernetes through Rancher, with Kafka event streaming between them.",
    ],
    links: [
      { label: "Coot AI", href: "https://coot.ai" },
      { label: "Models on Hugging Face", href: "https://huggingface.co/Coot-AI" },
    ],
  },
  {
    org: "CantiLever",
    role: "Data Science Intern, NLP and AI agents",
    from: "Jul 2025",
    to: "Dec 2025",
    points: [
      "Designed agentic NLP pipelines that pull structured data out of resumes.",
      "Built a scoring engine that matches a resume to a job by keywords and vector similarity.",
      "Shipped it as a Streamlit app that reads PDF, DOCX and TXT.",
    ],
  },
  {
    org: "IBM",
    role: "Summer Trainee, AI agents and automation",
    from: "Jun 2025",
    to: "Aug 2025",
    points: [
      "Built conversational agents on IBM Watson with intent classification and multi-turn memory.",
      "Fine-tuned BERT and GPT models for domain-specific dialogue.",
      "Designed the REST APIs that connect the agents to web and mobile apps.",
    ],
  },
];

export interface Power {
  name: string;
  does: string;
  tools: string[];
}

export const powers: Power[] = [
  { name: "Agents", does: "LLM agents that call tools, keep memory and cite their sources.", tools: ["LangGraph", "RAG", "MCP", "embeddings", "spaCy"] },
  { name: "Inference", does: "Models served as their own service, on local or cloud hardware.", tools: ["vLLM", "Ollama", "llama.cpp", "PyTorch", "Transformers"] },
  { name: "Vision", does: "Computer vision features that run in production.", tools: ["OpenCV", "MediaPipe", "CNNs", "EasyOCR"] },
  { name: "Backends", does: "APIs and event streams behind the models.", tools: ["Python", "TypeScript", "Rust", "FastAPI", "NestJS", "Kafka"] },
  { name: "Deploys", does: "Containers, clusters and pipelines.", tools: ["Docker", "Kubernetes", "Rancher", "AWS", "GitHub Actions"] },
  { name: "Interfaces", does: "The part people touch.", tools: ["React", "Next.js", "Tauri", "Tailwind"] },
  { name: "Data", does: "Storage and vector search.", tools: ["PostgreSQL", "pgvector", "MongoDB", "Redis", "FAISS"] },
];
