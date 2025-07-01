
import { ExternalLink, Github, Calendar } from 'lucide-react';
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
      status: 'In Progress'
    },
    {
      title: 'Sign Language MNIST Classifier',
      period: '2024',
      description: 'CNN-based model for recognizing American Sign Language letters using the Sign Language MNIST dataset. Trained to classify 28x28 grayscale images of hand signs representing letters A–Y into 24 categories.',
      techStack: ['TensorFlow', 'CNN', 'Python', 'Image Classification', 'ASL'],
      image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/SignLanguage',
      liveUrl: '#',
      status: 'Completed'
    },
    {
      title: 'Flower Detection Using Deep Learning',
      period: 'Feb 2025 – May 2025',
      description: 'CNN-based model for classifying flower images with image augmentation and comprehensive evaluation metrics. Achieved high accuracy through transfer learning.',
      techStack: ['TensorFlow', 'Keras', 'Python', 'CNN', 'Image Processing'],
      image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/Flower-Detection',
      liveUrl: '#',
      status: 'Completed'
    },
    {
      title: 'Email Spam Detection System',
      period: '2024',
      description: 'Binary classifier using KNN/SVM with strong preprocessing using TF-IDF vectorization. Implemented comprehensive feature engineering for optimal performance.',
      techStack: ['Scikit-learn', 'NLP', 'Python', 'TF-IDF', 'SVM', 'KNN'],
      image: 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?w=600&h=400&fit=crop',
      githubUrl: 'https://github.com/Sane219/EmailClassifier',
      liveUrl: '#',
      status: 'Completed'
    }
  ];

  return (
    <section id="portfolio" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Featured Projects
          </h2>
          <div className="w-20 h-1 bg-blue-600 mx-auto rounded-full"></div>
          <p className="text-lg text-gray-600 mt-6 max-w-2xl mx-auto">
            Showcasing my expertise in AI, machine learning, and data science through real-world applications
          </p>
        </div>

        <div className="grid lg:grid-cols-1 gap-12">
          {projects.map((project, index) => (
            <div 
              key={project.title}
              className={`bg-gray-50 rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-500 transform hover:-translate-y-2 animate-fade-in ${
                index % 2 === 1 ? 'lg:flex-row-reverse' : ''
              }`}
              style={{
                animationDelay: `${index * 0.2}s`
              }}
            >
              <div className={`lg:flex ${index % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}>
                {/* Project Image */}
                <div className="lg:w-1/2">
                  <div className="relative h-64 lg:h-full overflow-hidden">
                    <img 
                      src={project.image} 
                      alt={project.title}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                    />
                    <div className="absolute top-4 left-4">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-300 hover:scale-105 ${
                        project.status === 'In Progress' 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {project.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Project Details */}
                <div className="lg:w-1/2 p-8 lg:p-12 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-blue-600 mb-4 animate-slide-in-right" style={{ animationDelay: `${index * 0.1}s` }}>
                    <Calendar size={16} />
                    <span className="text-sm font-medium">{project.period}</span>
                  </div>
                  
                  <h3 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4 animate-slide-in-right hover:text-blue-600 transition-colors duration-300" style={{ animationDelay: `${index * 0.15}s` }}>
                    {project.title}
                  </h3>
                  
                  <p className="text-gray-700 mb-6 leading-relaxed animate-slide-in-right" style={{ animationDelay: `${index * 0.2}s` }}>
                    {project.description}
                  </p>
                  
                  {/* Tech Stack */}
                  <div className="mb-8 animate-slide-in-right" style={{ animationDelay: `${index * 0.25}s` }}>
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Technologies Used:</h4>
                    <div className="flex flex-wrap gap-2">
                      {project.techStack.map((tech, techIndex) => (
                        <span 
                          key={tech}
                          className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium transition-all duration-300 hover:bg-blue-200 hover:scale-105 animate-scale-in"
                          style={{ animationDelay: `${(index * 0.1) + (techIndex * 0.05)}s` }}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-4 animate-slide-in-right" style={{ animationDelay: `${index * 0.3}s` }}>
                    <Button 
                      asChild
                      className="bg-blue-600 hover:bg-blue-700 text-white transform transition-all duration-300 hover:scale-105 hover:shadow-lg"
                    >
                      <a 
                        href={project.githubUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-2"
                      >
                        <Github size={20} />
                        View Code
                      </a>
                    </Button>
                    
                    {project.liveUrl !== '#' && (
                      <Button 
                        variant="outline"
                        asChild
                        className="border-blue-600 text-blue-600 hover:bg-blue-50 transform transition-all duration-300 hover:scale-105"
                      >
                        <a 
                          href={project.liveUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-2"
                        >
                          <ExternalLink size={20} />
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
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-8 border border-blue-100 transition-all duration-500 hover:shadow-lg transform hover:-translate-y-1">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Explore More Projects
            </h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Discover additional projects, experiments, and open-source contributions on my GitHub profile
            </p>
            <Button 
              asChild
              className="bg-blue-600 hover:bg-blue-700 text-white transform transition-all duration-300 hover:scale-105 hover:shadow-lg"
            >
              <a 
                href="https://github.com/Sane219" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 mx-auto w-fit"
              >
                <Github size={20} />
                View All Projects on GitHub
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Portfolio;
