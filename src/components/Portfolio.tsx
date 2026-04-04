import { motion } from 'motion/react';
import { ExternalLink, Github, Calendar, Sparkles, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollReveal, StaggerContainer, StaggerItem } from './Animations';

const Portfolio = () => {
  const projects = [
    {
      title: 'Ai-Powered Legal Document Summarizer',
      period: 'Aug 2025',
      description: 'Advanced AI tool leveraging Legal BERT and BART transformer models to generate concise, accurate summaries of legal documents. Features extractive & abstractive summarization, jurisdiction detection, automated clause risk assessment (High/Medium/Low), entity recognition, and a multi-tab Streamlit interface with real-time processing.',
      techStack: ['Python', 'Legal BERT', 'BART', 'spaCy', 'Streamlit', 'Transformers'],
      image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/Ai-Powered-Legal-Summarizer',
      liveUrl: 'https://lawtool.streamlit.app/',
      status: 'Completed',
      gradient: 'from-cyan-500 to-blue-600',
    },
    {
      title: 'RAD Knowledge Assistant (RAG System)',
      period: 'Aug 2025',
      description: 'Retrieval-Augmented Generation system that answers queries using private document collections while minimizing hallucinations. Features FAISS vector similarity search, grounded answers with source citations, FastAPI backend, Docker deployment, and OpenRouter integration with 50+ AI models including Llama, Claude, and GPT.',
      techStack: ['Python', 'FastAPI', 'FAISS', 'SentenceTransformers', 'Docker', 'Streamlit'],
      image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/RAD-Knowledge-Assistant',
      liveUrl: 'https://rad-knowledge-assistant.streamlit.app/',
      status: 'Completed',
      gradient: 'from-purple-500 to-pink-600',
    },
    {
      title: 'NutriBot – AI Food Health Analyzer',
      period: 'Aug 2025',
      description: 'Web application that analyzes food packaging images using EasyOCR and computer vision to determine product healthiness. Predicts health scores (0-100) via Random Forest trained on 7,058 USDA foods with 16 nutritional attributes, classifies diet type (Vegan/Vegetarian/Non-Veg), and provides personalized dietary suggestions.',
      techStack: ['Python', 'EasyOCR', 'Scikit-learn', 'Random Forest', 'Plotly', 'USDA API'],
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/NutriBot',
      liveUrl: 'https://nutribot02.streamlit.app/',
      status: 'Completed',
      gradient: 'from-green-500 to-teal-600',
    },
    {
      title: 'ATS Resume Optimizer',
      period: 'Jul 2025',
      description: 'NLP-powered resume screening tool that extracts personal information, skills, experience, and education using spaCy. Generates ATS-optimized resumes tailored for 10+ job positions (Software Engineer, Data Scientist, DevOps, etc.) with keyword matching, professional formatting, and PDF generation via ReportLab.',
      techStack: ['Python', 'spaCy', 'NLP', 'ReportLab', 'Scikit-learn', 'Streamlit'],
      image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/ATS-resume',
      liveUrl: 'https://ats-resume-1.streamlit.app/',
      status: 'Completed',
      gradient: 'from-orange-500 to-red-600',
    },
  ];

  return (
    <section id="portfolio" className="py-20 bg-background relative overflow-hidden">
      {/* Background Grid */}
      <div className="absolute inset-0 bg-grid opacity-20 dark:opacity-10"></div>

      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.1, 0.05] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-0 left-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.05, 0.08, 0.05] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-0 right-1/4 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl"
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <ScrollReveal direction="up" distance={40}>
          <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex items-center justify-center gap-2 mb-4"
            >
              <Sparkles className="text-cyan-400" size={28} />
              <h2 className="text-3xl sm:text-4xl font-bold">
                Featured <span className="gradient-text">Projects</span>
              </h2>
              <Sparkles className="text-purple-400" size={28} />
            </motion.div>
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              className="w-32 h-1 bg-gradient-to-r from-cyan-500 to-purple-600 mx-auto rounded-full"
            />
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-lg text-muted-foreground mt-6 max-w-2xl mx-auto"
            >
              Showcasing my expertise in AI, machine learning, and data science through real-world applications
            </motion.p>
          </div>
        </ScrollReveal>

        <StaggerContainer staggerDelay={0.2} className="space-y-8 sm:space-y-12">
          {projects.map((project, index) => (
            <StaggerItem key={project.title} direction={index % 2 === 0 ? 'left' : 'right'} distance={60}>
              <motion.div
                whileHover={{ y: -8, transition: { duration: 0.3 } }}
                className="bg-card rounded-2xl overflow-hidden shadow-xl border border-border/50 hover:shadow-2xl hover:border-cyan-500/30 transition-all duration-500 group"
              >
                <div className="lg:flex">
                  {/* Project Image */}
                  <div className="lg:w-1/2 relative overflow-hidden">
                    <div className="relative h-48 sm:h-64 lg:h-80 overflow-hidden">
                      <motion.img
                        whileHover={{ scale: 1.1 }}
                        transition={{ duration: 0.7 }}
                        src={project.image}
                        alt={project.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-80"></div>

                      {/* Status Badge */}
                      <div className="absolute top-4 left-4 z-10">
                        <motion.span
                          whileHover={{ scale: 1.1 }}
                          className={`px-4 py-2 rounded-full text-sm font-medium shadow-lg backdrop-blur-sm ${
                            project.status === 'In Progress'
                              ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-400/30'
                              : 'bg-green-500/20 text-green-300 border border-green-400/30'
                          }`}
                        >
                          {project.status}
                        </motion.span>
                      </div>
                    </div>
                  </div>

                  {/* Project Details */}
                  <div className="lg:w-1/2 p-8 lg:p-10 flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-cyan-400 mb-3">
                      <Calendar size={14} />
                      <span className="text-sm font-medium">{project.period}</span>
                    </div>

                    <motion.h3
                      whileHover={{ scale: 1.02 }}
                      className="text-2xl lg:text-3xl font-bold mb-4 group-hover:gradient-text transition-all duration-300"
                    >
                      {project.title}
                    </motion.h3>

                    <p className="text-muted-foreground mb-6 leading-relaxed">
                      {project.description}
                    </p>

                    {/* Tech Stack */}
                    <div className="mb-8">
                      <h4 className="text-sm font-semibold text-cyan-400 mb-3 flex items-center gap-2">
                        <Sparkles size={14} />
                        Technologies Used:
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {project.techStack.map((tech) => (
                          <motion.span
                            key={tech}
                            whileHover={{ scale: 1.1, y: -2 }}
                            className="px-3 py-1 bg-muted/50 border border-border/50 text-muted-foreground rounded-full text-sm font-medium hover:bg-cyan-500/10 hover:border-cyan-500/30 hover:text-cyan-400 transition-all duration-300 cursor-default"
                          >
                            {tech}
                          </motion.span>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-4">
                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Button
                          asChild
                          className={`bg-gradient-to-r ${project.gradient} hover:opacity-90 text-white shadow-lg border-0`}
                        >
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2"
                            aria-label={`View ${project.title} source code on GitHub`}
                          >
                            <Github size={18} />
                            View Code
                            <ArrowUpRight size={14} className="ml-1" />
                          </a>
                        </Button>
                      </motion.div>

                      {project.liveUrl !== '#' && (
                        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                          <Button
                            variant="outline"
                            asChild
                            className="border-2 border-purple-500/50 text-purple-400 hover:bg-purple-500/20 hover:border-purple-400"
                          >
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2"
                              aria-label={`View ${project.title} live demo`}
                            >
                              <ExternalLink size={18} />
                              Live Demo
                            </a>
                          </Button>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* More Projects CTA */}
        <ScrollReveal direction="up" distance={40} delay={0.3}>
          <motion.div
            whileHover={{ y: -5, scale: 1.01 }}
            className="mt-16 bg-card/50 backdrop-blur-sm rounded-2xl p-8 border border-border/50 text-center transition-all duration-500 hover:shadow-2xl hover:shadow-cyan-500/10 group"
          >
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="text-cyan-400" size={24} />
              <h3 className="text-xl font-semibold">
                Explore More <span className="gradient-text">Projects</span>
              </h3>
              <Sparkles className="text-purple-400" size={24} />
            </div>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Discover additional projects, experiments, and open-source contributions on my GitHub profile
            </p>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                asChild
                className="bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 hover:opacity-90 text-white shadow-xl border-0 px-8 py-3"
              >
                <a
                  href="https://github.com/Sane219"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 mx-auto w-fit"
                  aria-label="View all projects on GitHub"
                >
                  <Github size={20} />
                  View All Projects on GitHub
                  <ArrowUpRight size={16} />
                </a>
              </Button>
            </motion.div>
          </motion.div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default Portfolio;
