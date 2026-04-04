import { motion } from 'motion/react';
import { GraduationCap, Calendar, Briefcase, Award, TrendingUp, Code2, Trophy, Server, Database } from 'lucide-react';
import { ScrollReveal, StaggerContainer, StaggerItem } from './Animations';

const About = () => {
  const certifications = [
    'Power BI Data Modelling (Microsoft)',
    'ChatGPT Prompt Engineering',
    'Data Structures & Algorithms',
    'Google Analytics Certification'
  ];

  const achievements = [
    'LeetCode 50 Days Badge 2025',
    'Top Performer – Big Shot Mock Stock Competition'
  ];

  const stats = [
    { icon: Code2, value: '3', label: 'Internships', color: 'cyan' },
    { icon: TrendingUp, value: '3', label: 'Featured Projects', color: 'purple' },
    { icon: Award, value: '4', label: 'Certifications', color: 'green' },
    { icon: Trophy, value: '8.2', label: 'CGPA / 10', color: 'orange' },
  ];

  return (
    <section id="about" className="py-20 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-20 dark:opacity-10"></div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <ScrollReveal direction="up" distance={40}>
          <div className="text-center mb-16">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl sm:text-4xl font-bold mb-4"
            >
              About <span className="gradient-text">Me</span>
            </motion.h2>
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              className="w-20 h-1 bg-gradient-to-r from-cyan-500 to-purple-600 mx-auto rounded-full"
            />
          </div>
        </ScrollReveal>

        {/* Stats Row */}
        <StaggerContainer staggerDelay={0.1} className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-16">
          {stats.map((stat) => (
            <StaggerItem key={stat.label}>
              <motion.div
                whileHover={{ y: -5, scale: 1.02 }}
                className="bg-card p-6 rounded-xl border border-border/50 text-center shadow-md hover:shadow-lg transition-all duration-300"
              >
                <motion.div
                  whileHover={{ scale: 1.2, rotate: 10 }}
                  className={`w-12 h-12 mx-auto mb-3 rounded-xl bg-gradient-to-br from-${stat.color}-500 to-${stat.color}-600 flex items-center justify-center`}
                >
                  <stat.icon size={20} className="text-white" />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="text-2xl font-bold gradient-text mb-1"
                >
                  {stat.value}
                </motion.div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Professional Summary */}
        <ScrollReveal direction="up" distance={40}>
          <div className="text-center mb-12">
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              B.Tech student in Artificial Intelligence & Data Science with hands-on experience across 
              <span className="text-cyan-400 font-medium"> ML model development</span>,{' '}
              <span className="text-purple-400 font-medium">full-stack engineering</span>, and{' '}
              <span className="text-green-400 font-medium">DevOps infrastructure</span>. 
              Proven ability to build production-ready solutions — from decoupled inference services reducing API latency by 45% 
              to real-time computer vision systems and agentic NLP pipelines.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Experience */}
          <ScrollReveal direction="left" distance={40}>
            <div>
              <h3 className="text-xl sm:text-2xl font-semibold mb-6 sm:mb-8 flex items-center gap-3">
                <motion.div
                  whileHover={{ rotate: 15 }}
                  className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center"
                >
                  <Briefcase size={20} className="text-white" />
                </motion.div>
                Professional Experience
              </h3>

              {/* Timeline */}
              <div className="relative space-y-8 pl-8 border-l-2 border-border/50">
                {[
                  {
                    title: 'AI Intern – Full Stack & DevOps',
                    company: 'Codeacious',
                    location: 'Remote, India',
                    period: 'Jan 2026 – Present',
                    bullets: [
                      'Architected decoupled model inference service, reducing p95 API response time by ~45%',
                      'Migrated Python env from venv to uv, cutting Docker build time by ~65%',
                      'Containerized services with Docker & orchestrated K8s deployments via Rancher',
                      'Integrated Kafka pub/sub for async data pipelines, improving system resilience',
                      'Built end-to-end AI features: CV inference, React/TS frontends, NestJS/MongoDB backends',
                    ],
                    color: 'cyan',
                    icon: Server,
                  },
                  {
                    title: 'Data Science Intern – NLP & AI Agents',
                    company: 'CantiLever.in',
                    location: 'Remote, Delhi, India',
                    period: 'Jul 2025 – Dec 2025',
                    bullets: [
                      'Designed agentic NLP pipelines for automated resume parsing & entity extraction',
                      'Built ATS optimization engine using semantic keyword matching & vector similarity',
                      'Delivered multi-format Streamlit interface with modular ML architecture',
                    ],
                    color: 'purple',
                    icon: Database,
                  },
                  {
                    title: 'Summer Trainee – AI Agents & Automation',
                    company: 'IBM',
                    location: 'Remote, Delhi, India',
                    period: 'Jun 2025 – Aug 2025',
                    bullets: [
                      'Engineered conversational AI agents using IBM Watson with intent classification',
                      'Fine-tuned transformer models (BERT, GPT) for domain-specific dialogue',
                      'Designed RESTful APIs for production-ready bot deployment at scale',
                    ],
                    color: 'green',
                    icon: Briefcase,
                  },
                ].map((exp, index) => (
                  <motion.div
                    key={exp.title}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.15, duration: 0.5 }}
                    className="relative"
                  >
                    {/* Timeline dot */}
                    <motion.div
                      whileHover={{ scale: 1.5 }}
                      className={`absolute -left-[41px] top-1 w-5 h-5 rounded-full bg-gradient-to-br from-${exp.color}-500 to-${exp.color}-600 border-4 border-background shadow-lg`}
                    />

                    <div className="bg-card p-6 rounded-xl border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 group">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <Calendar size={14} />
                        <span>{exp.period}</span>
                      </div>
                      <h4 className="text-lg font-semibold group-hover:text-cyan-400 transition-colors duration-300">{exp.title}</h4>
                      <p className="text-sm text-cyan-400 font-medium mb-3">{exp.company} | {exp.location}</p>
                      <ul className="space-y-1">
                        {exp.bullets.map((bullet) => (
                          <li key={bullet} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-cyan-400 mt-1">▹</span>
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {/* Education, Certifications & Achievements */}
          <ScrollReveal direction="right" distance={40}>
            <div className="space-y-10">
              {/* Education */}
              <div>
                <h3 className="text-2xl font-semibold mb-6 flex items-center gap-3">
                  <motion.div
                    whileHover={{ rotate: 15 }}
                    className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center"
                  >
                    <GraduationCap size={20} className="text-white" />
                  </motion.div>
                  Education
                </h3>

                <motion.div
                  whileHover={{ y: -5 }}
                  className="bg-card p-6 rounded-xl border border-border/50 shadow-md hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <Calendar size={14} />
                    <span>2022 – 2026</span>
                  </div>
                  <h4 className="text-lg font-semibold">B.Tech – Artificial Intelligence & Data Science</h4>
                  <p className="text-sm text-purple-400 font-medium">Maharaja Agrasen Institute of Technology, Delhi</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="px-3 py-1 bg-cyan-500/10 text-cyan-400 rounded-full text-sm font-medium border border-cyan-500/20">
                      GPA: 8.2 / 10
                    </span>
                  </div>
                  <div className="mt-3 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Coursework:</span> Machine Learning, Deep Learning, NLP, Computer Vision, DSA, DBMS
                  </div>
                </motion.div>
              </div>

              {/* Certifications */}
              <div>
                <h3 className="text-2xl font-semibold mb-6 flex items-center gap-3">
                  <motion.div
                    whileHover={{ rotate: 15 }}
                    className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center"
                  >
                    <Award size={20} className="text-white" />
                  </motion.div>
                  Certifications
                </h3>

                <StaggerContainer staggerDelay={0.1} className="grid gap-3">
                  {certifications.map((cert) => (
                    <StaggerItem key={cert}>
                      <motion.div
                        whileHover={{ x: 5 }}
                        className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border/50 hover:border-green-500/50 transition-all duration-300"
                      >
                        <Award size={18} className="text-green-400 flex-shrink-0" />
                        <span className="text-sm font-medium">{cert}</span>
                      </motion.div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>

              {/* Achievements */}
              <div>
                <h3 className="text-2xl font-semibold mb-6 flex items-center gap-3">
                  <motion.div
                    whileHover={{ rotate: 15 }}
                    className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center"
                  >
                    <Trophy size={20} className="text-white" />
                  </motion.div>
                  Achievements
                </h3>

                <StaggerContainer staggerDelay={0.1} className="grid gap-3">
                  {achievements.map((achievement) => (
                    <StaggerItem key={achievement}>
                      <motion.div
                        whileHover={{ x: 5 }}
                        className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border/50 hover:border-orange-500/50 transition-all duration-300"
                      >
                        <Trophy size={18} className="text-orange-400 flex-shrink-0" />
                        <span className="text-sm font-medium">{achievement}</span>
                      </motion.div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};

export default About;
