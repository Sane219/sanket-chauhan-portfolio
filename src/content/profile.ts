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
}

export const jobs: Job[] = [
  {
    org: "Codeacious",
    role: "AI Engineer",
    from: "Jan 2026",
    to: "now",
    points: [
      "Split model inference out of the application layer. p95 API response time fell by about 45%, and inference and backend pods now scale separately.",
      "Moved the Python environment from venv to uv. Docker images build about 65% faster, and cold-start setup went from about 3 minutes to under 15 seconds.",
      "Run the services in Docker on AWS-hosted Kubernetes, managed through Rancher, with rolling updates and horizontal scaling.",
      "Added Kafka event streaming between the microservices.",
      "Build AI features end to end: computer vision inference, React and TypeScript frontends, NestJS and MongoDB backends.",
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
