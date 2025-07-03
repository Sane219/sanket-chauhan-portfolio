
import { ExternalLink, Github, Calendar, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Portfolio = () => {
  const projects = [
    {
      title: 'AI Question Paper Chatbot',
      period: 'Feb 2025 – Present',
      description: 'Extracts and answers scanned questions using OCR and FLAN-T5. Built with advanced natural language processing to understand and respond to educational queries.',
      techStack: ['Python', 'Hugging Face', 'Google Colab', 'OCR', 'FLAN-T5'],
      image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/QuestionPaperSolver',
      liveUrl: '#',
      status: 'In Progress',
      gradient: 'from-cyan-500 to-blue-600'
    },
    {
      title: 'Sign Language MNIST Classifier',
      period: '2024',
      description: 'CNN-based model for recognizing American Sign Language letters using the Sign Language MNIST dataset. Trained to classify 28x28 grayscale images of hand signs representing letters A–Y into 24 categories.',
      techStack: ['TensorFlow', 'CNN', 'Python', 'Image Classification', 'ASL'],
      image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/SignLanguage',
      liveUrl: '#',
      status: 'Completed',
      gradient: 'from-purple-500 to-pink-600'
    },
    {
      title: 'Flower Detection Using Deep Learning',
      period: 'Feb 2025 – May 2025',
      description: 'CNN-based model for classifying flower images with image augmentation and comprehensive evaluation metrics. Achieved high accuracy through transfer learning.',
      techStack: ['TensorFlow', 'Keras', 'Python', 'CNN', 'Image Processing'],
      image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/Flower-Detection',
      liveUrl: '#',
      status: 'Completed',
      gradient: 'from-green-500 to-teal-600'
    },
    {
      title: 'Email Spam Detection System',
      period: '2024',
      description: 'Binary classifier using KNN/SVM with strong preprocessing using TF-IDF vectorization. Implemented comprehensive feature engineering for optimal performance.',
      techStack: ['Scikit-learn', 'NLP', 'Python', 'TF-IDF', 'SVM', 'KNN'],
      image: 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/EmailClassifier',
      liveUrl: '#',
      status: 'Completed',
      gradient: 'from-orange-500 to-red-600'
    }
  ];

  return (
    <section id="portfolio" className="py-20 bg-gradient-to-br from-slate-950 via-gray-900 to-slate-950 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/4 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-purple-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(6,182,212,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.03)_1px,transparent_1px)] bg-[size:50px_50px]"></div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16 animate-fade-in">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="text-cyan-400 animate-pulse" size={32} />
            <h2 className="text-3xl sm:text-4xl font-bold text-transparent bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text">
              Featured Projects
            </h2>
            <Sparkles className="text-purple-400 animate-pulse" size={32} style={{ animationDelay: '0.5s' }} />
          </div>
          <div className="w-32 h-1 bg-gradient-to-r from-cyan-500 to-purple-600 mx-auto rounded-full animate-pulse"></div>
          <p className="text-lg text-gray-300 mt-6 max-w-2xl mx-auto animate-slide-in-right" style={{ animationDelay: '0.3s' }}>
            Showcasing my expertise in AI, machine learning, and data science through real-world applications
          </p>
        </div>

        <div className="grid lg:grid-cols-1 gap-12">
          {projects.map((project, index) => (
            <div 
              key={project.title}
              className={`bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl hover:shadow-cyan-500/20 transition-all duration-700 transform hover:-translate-y-4 hover:scale-[1.02] animate-fade-in ${
                index % 2 === 1 ? 'lg:flex-row-reverse' : ''
              }`}
              style={{
                animationDelay: `${index * 0.2}s`
              }}
            >
              <div className={`lg:flex ${index % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}>
                {/* Project Image */}
                <div className="lg:w-1/2 relative group">
                  <div className="relative h-64 lg:h-full overflow-hidden">
                    <img 
                      src={project.image} 
                      alt={project.title}
                      className="w-full h-full object-cover transition-all duration-700 group-hover:scale-125 group-hover:rotate-2"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="absolute top-4 left-4 z-10">
                      <span className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-500 hover:scale-110 transform shadow-lg backdrop-blur-sm ${
                        project.status === 'In Progress' 
                          ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-400/30 hover:shadow-yellow-400/25' 
                          : 'bg-green-500/20 text-green-300 border border-green-400/30 hover:shadow-green-400/25'
                      }`}>
                        {project.status}
                      </span>
                    </div>
                    {/* Floating Animation Elements */}
                    <div className="absolute top-1/4 right-4 w-3 h-3 bg-cyan-400 rounded-full animate-bounce opacity-60"></div>
                    <div className="absolute bottom-1/3 left-6 w-2 h-2 bg-purple-400 rounded-full animate-pulse opacity-80"></div>
                  </div>
                </div>

                {/* Project Details */}
                <div className="lg:w-1/2 p-8 lg:p-12 flex flex-col justify-center relative">
                  {/* Glowing Background Effect */}
                  <div className={`absolute inset-0 bg-gradient-to-r ${project.gradient} opacity-5 rounded-r-2xl`}></div>
                  
                  <div className="flex items-center gap-2 text-cyan-400 mb-4 animate-slide-in-right relative z-10" style={{ animationDelay: `${index * 0.1}s` }}>
                    <Calendar size={16} className="animate-pulse" />
                    <span className="text-sm font-medium">{project.period}</span>
                  </div>
                  
                  <h3 className="text-2xl lg:text-3xl font-bold text-white mb-4 animate-slide-in-right hover:text-transparent hover:bg-gradient-to-r hover:from-cyan-400 hover:to-purple-500 hover:bg-clip-text transition-all duration-500 relative z-10" style={{ animationDelay: `${index * 0.15}s` }}>
                    {project.title}
                  </h3>
                  
                  <p className="text-gray-300 mb-6 leading-relaxed animate-slide-in-right relative z-10" style={{ animationDelay: `${index * 0.2}s` }}>
                    {project.description}
                  </p>
                  
                  {/* Tech Stack */}
                  <div className="mb-8 animate-slide-in-right relative z-10" style={{ animationDelay: `${index * 0.25}s` }}>
                    <h4 className="text-sm font-semibold text-cyan-300 mb-3 flex items-center gap-2">
                      <Sparkles size={16} className="animate-spin" style={{ animationDuration: '3s' }} />
                      Technologies Used:
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {project.techStack.map((tech, techIndex) => (
                        <span 
                          key={tech}
                          className="px-3 py-1 bg-slate-800/50 border border-slate-600/50 text-gray-300 rounded-full text-sm font-medium transition-all duration-500 hover:bg-gradient-to-r hover:from-cyan-500/20 hover:to-blue-500/20 hover:border-cyan-400/50 hover:text-cyan-300 hover:scale-110 hover:shadow-lg hover:shadow-cyan-400/25 transform animate-scale-in backdrop-blur-sm"
                          style={{ animationDelay: `${(index * 0.1) + (techIndex * 0.05)}s` }}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-4 animate-slide-in-right relative z-10" style={{ animationDelay: `${index * 0.3}s` }}>
                    <Button 
                      asChild
                      className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white transform transition-all duration-500 hover:scale-110 hover:shadow-xl hover:shadow-cyan-500/50 border-0"
                    >
                      <a 
                        href={project.githubUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-2"
                      >
                        <Github size={20} className="animate-pulse" />
                        View Code
                      </a>
                    </Button>
                    
                    {project.liveUrl !== '#' && (
                      <Button 
                        variant="outline"
                        asChild
                        className="border-2 border-purple-500/50 text-purple-400 hover:bg-purple-500/20 hover:border-purple-400 hover:text-purple-300 transform transition-all duration-500 hover:scale-110 hover:shadow-lg hover:shadow-purple-500/25 backdrop-blur-sm"
                      >
                        <a 
                          href={project.liveUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-2"
                        >
                          <ExternalLink size={20} className="animate-bounce" />
                          Live Demo
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* More Projects CTA */}
        <div className="text-center mt-16 animate-fade-in" style={{ animationDelay: '0.8s' }}>
          <div className="bg-gradient-to-r from-slate-900/80 to-slate-800/80 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50 transition-all duration-700 hover:shadow-2xl hover:shadow-cyan-500/20 transform hover:-translate-y-2 hover:scale-105 relative overflow-hidden">
            {/* Animated Background Pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(6,182,212,0.1),transparent_70%)] animate-pulse"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Sparkles className="text-cyan-400 animate-spin" size={24} style={{ animationDuration: '3s' }} />
                <h3 className="text-xl font-semibold text-transparent bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text">
                  Explore More Projects
                </h3>
                <Sparkles className="text-purple-400 animate-spin" size={24} style={{ animationDuration: '3s', animationDelay: '1.5s' }} />
              </div>
              <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                Discover additional projects, experiments, and open-source contributions on my GitHub profile
              </p>
              <Button 
                asChild
                className="bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 hover:from-cyan-600 hover:via-blue-700 hover:to-purple-700 text-white transform transition-all duration-500 hover:scale-110 hover:shadow-2xl hover:shadow-cyan-500/50 border-0 px-8 py-3"
              >
                <a 
                  href="https://github.com/Sane219" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 mx-auto w-fit"
                >
                  <Github size={20} className="animate-pulse" />
                  View All Projects on GitHub
                  <Sparkles size={16} className="animate-bounce" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Portfolio;
