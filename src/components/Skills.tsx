import { motion } from 'motion/react';
import { Code, Brain, BarChart3, Settings, Eye, Server, Database, Wrench } from 'lucide-react';
import { ScrollReveal, StaggerContainer, StaggerItem } from './Animations';

const Skills = () => {
  const skillCategories = [
    {
      title: 'Languages',
      icon: Code,
      skills: ['Python', 'TypeScript', 'JavaScript', 'Java', 'C++', 'SQL'],
      gradient: 'from-cyan-500 to-blue-600',
      bgGradient: 'from-cyan-500/10 to-blue-600/10',
    },
    {
      title: 'AI / ML',
      icon: Brain,
      skills: ['TensorFlow', 'Keras', 'Scikit-learn', 'vLLM', 'BERT', 'GPT', 'Transformer Fine-tuning', 'LLM Inference'],
      gradient: 'from-purple-500 to-pink-600',
      bgGradient: 'from-purple-500/10 to-pink-600/10',
    },
    {
      title: 'AI Agents & NLP',
      icon: Server,
      skills: ['Agentic Workflows', 'IBM Watson', 'Intent Classification', 'Entity Extraction', 'Semantic Embeddings', 'NLP Pipelines'],
      gradient: 'from-indigo-500 to-violet-600',
      bgGradient: 'from-indigo-500/10 to-violet-600/10',
    },
    {
      title: 'Computer Vision',
      icon: Eye,
      skills: ['OpenCV', 'MediaPipe', 'CNN', 'Image Classification', 'Real-time Inference'],
      gradient: 'from-green-500 to-teal-600',
      bgGradient: 'from-green-500/10 to-teal-600/10',
    },
    {
      title: 'Web & Backend',
      icon: Database,
      skills: ['React', 'NestJS', 'REST APIs', 'MongoDB', 'Microservices'],
      gradient: 'from-orange-500 to-red-600',
      bgGradient: 'from-orange-500/10 to-red-600/10',
    },
    {
      title: 'DevOps & Infrastructure',
      icon: Settings,
      skills: ['Docker', 'Kubernetes (K8s)', 'Rancher', 'Kafka', 'Pub/Sub', 'uv', 'CI/CD'],
      gradient: 'from-yellow-500 to-orange-600',
      bgGradient: 'from-yellow-500/10 to-orange-600/10',
    },
    {
      title: 'Data & Visualization',
      icon: BarChart3,
      skills: ['Pandas', 'NumPy', 'Plotly', 'Power BI', 'Streamlit'],
      gradient: 'from-pink-500 to-rose-600',
      bgGradient: 'from-pink-500/10 to-rose-600/10',
    },
    {
      title: 'Tools',
      icon: Wrench,
      skills: ['Git', 'GitHub', 'VS Code', 'Jupyter Notebook', 'Postman'],
      gradient: 'from-slate-500 to-gray-600',
      bgGradient: 'from-slate-500/10 to-gray-600/10',
    },
  ];

  const services = [
    {
      title: 'AI/ML Model Development',
      description: 'LSTM, CNN models with TensorFlow & Keras',
      icon: '🤖',
    },
    {
      title: 'NLP & Text Processing',
      description: 'Resume parsing, semantic matching, BERT/GPT',
      icon: '📝',
    },
    {
      title: 'Computer Vision',
      description: 'Real-time detection with MediaPipe & OpenCV',
      icon: '👁️',
    },
    {
      title: 'AI Chatbots',
      description: 'IBM Watson bots with intent recognition',
      icon: '💬',
    },
  ];

  return (
    <section id="skills" className="py-20 bg-background relative overflow-hidden">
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
              Technical <span className="gradient-text">Skills</span>
            </motion.h2>
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              className="w-20 h-1 bg-gradient-to-r from-cyan-500 to-purple-600 mx-auto rounded-full"
            />
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-lg text-muted-foreground mt-6 max-w-2xl mx-auto"
            >
              A comprehensive toolkit spanning AI/ML, full-stack development, and DevOps infrastructure
            </motion.p>
          </div>
        </ScrollReveal>

        <StaggerContainer staggerDelay={0.1} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-16 sm:mb-20">
          {skillCategories.map((category) => (
            <StaggerItem key={category.title}>
              <motion.div
                whileHover={{ y: -8, transition: { duration: 0.3 } }}
                className="relative bg-card rounded-2xl p-5 shadow-lg border border-border/50 hover:border-cyan-500/50 transition-all duration-300 overflow-hidden group"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${category.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>

                <div className="relative z-10">
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${category.gradient} flex items-center justify-center mb-4 shadow-lg`}
                  >
                    <category.icon size={22} className="text-white" />
                  </motion.div>

                  <h3 className="text-base font-semibold mb-3">{category.title}</h3>

                  <div className="flex flex-wrap gap-1.5">
                    {category.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 bg-muted/50 rounded-md text-xs font-medium text-muted-foreground border border-border/30"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Services Section */}
        <ScrollReveal direction="up" distance={40}>
          <div className="text-center mb-12">
            <h3 className="text-2xl font-bold mb-2">Services I <span className="gradient-text">Offer</span></h3>
            <div className="w-16 h-1 bg-gradient-to-r from-cyan-500 to-purple-600 mx-auto rounded-full"></div>
          </div>
        </ScrollReveal>

        <StaggerContainer staggerDelay={0.1} className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service) => (
            <StaggerItem key={service.title}>
              <motion.div
                whileHover={{ y: -5, transition: { duration: 0.3 } }}
                className="bg-card p-6 rounded-xl shadow-md border border-border/50 hover:border-cyan-500/30 transition-all duration-300 group"
              >
                <motion.div
                  whileHover={{ scale: 1.2 }}
                  className="text-3xl mb-4"
                >
                  {service.icon}
                </motion.div>
                <h4 className="font-semibold mb-2 group-hover:text-cyan-400 transition-colors duration-300">{service.title}</h4>
                <p className="text-muted-foreground text-sm">{service.description}</p>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
};

export default Skills;
