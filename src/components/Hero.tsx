
import { Github, Linkedin, Mail, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Hero = () => {
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="home" className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white pt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <div className="text-center lg:text-left">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
              Hi, I'm{' '}
              <span className="text-blue-600">Sanket Chauhan</span>
            </h1>
            
            <h2 className="text-xl sm:text-2xl text-gray-600 mb-6">
              AI & Data Science Specialist | BTech Student
            </h2>
            
            <p className="text-lg text-gray-700 mb-8 max-w-2xl">
              Passionate about building intelligent solutions through AI, ML, and data-driven insights. 
              Currently pursuing BTech in Artificial Intelligence & Data Science.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-8">
              <Button 
                onClick={() => scrollToSection('portfolio')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
              >
                View Portfolio
                <ArrowRight size={20} />
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => scrollToSection('contact')}
                className="border-blue-600 text-blue-600 hover:bg-blue-50 px-8 py-3 rounded-lg font-medium transition-all duration-200"
              >
                Contact Me
              </Button>
            </div>

            {/* Social Links */}
            <div className="flex gap-6 justify-center lg:justify-start">
              <a 
                href="https://github.com/Sane219" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors duration-200"
              >
                <Github size={24} className="text-gray-700" />
              </a>
              
              <a 
                href="https://linkedin.com/in/sanket-chauhan-2b8511285" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors duration-200"
              >
                <Linkedin size={24} className="text-gray-700" />
              </a>
              
              <a 
                href="mailto:sanketchauhan0987@gmail.com"
                className="p-3 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors duration-200"
              >
                <Mail size={24} className="text-gray-700" />
              </a>
            </div>
          </div>

          {/* Profile Image */}
          <div className="flex justify-center lg:justify-end">
            <div className="relative">
              <div className="w-80 h-80 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center shadow-2xl">
                <div className="w-72 h-72 bg-white rounded-full flex items-center justify-center">
                  <img 
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face"
                    alt="Sanket Chauhan"
                    className="w-64 h-64 rounded-full object-cover"
                  />
                </div>
              </div>
              
              {/* Floating elements */}
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center animate-bounce">
                <span className="text-2xl">🤖</span>
              </div>
              
              <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center animate-pulse">
                <span className="text-xl">📊</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
