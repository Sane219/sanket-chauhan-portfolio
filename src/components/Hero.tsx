import { Github, Mail, ArrowRight, Code, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';

const Hero = () => {
  const [typewriterText, setTypewriterText] = useState('');
  const fullText = 'AI & Data Science Student | Software Engineer';

  useEffect(() => {
    let index = 0;
    const timer = setInterval(() => {
      if (index <= fullText.length) {
        setTypewriterText(fullText.slice(0, index));
        index++;
      } else {
        clearInterval(timer);
      }
    }, 100);

    return () => clearInterval(timer);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="home" className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 pt-16 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Floating Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-blue-400 rounded-full opacity-60 animate-bounce"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`
            }}
          ></div>
        ))}
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <div className="text-center lg:text-left animate-fade-in">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 animate-slide-in-right">
              Hi, I'm{' '}
              <span className="text-transparent bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text">
                Sanket Chauhan
              </span>
            </h1>
            
            <h2 className="text-xl sm:text-2xl text-blue-200 mb-6 animate-slide-in-right min-h-[2rem]" style={{ animationDelay: '0.2s' }}>
              {typewriterText}
              <span className="animate-pulse">|</span>
            </h2>
            
            <p className="text-lg text-gray-300 mb-8 max-w-2xl animate-slide-in-right" style={{ animationDelay: '0.4s' }}>
              AI & Data Science student with hands-on experience in machine learning, deep learning, and full-stack development. 
              Skilled in Python, TensorFlow, and computer vision with proven ability to build production-ready solutions.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-8 animate-slide-in-right" style={{ animationDelay: '0.6s' }}>
              <Button 
                onClick={() => scrollToSection('portfolio')}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-cyan-500/25 hover:scale-105 transform"
              >
                View Portfolio
                <ArrowRight size={20} className="animate-bounce" />
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => scrollToSection('contact')}
                className="border-2 border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-slate-900 px-8 py-3 rounded-lg font-medium transition-all duration-300 shadow-lg hover:shadow-cyan-400/25 hover:scale-105 transform"
              >
                Contact Me
              </Button>

              <Button 
                asChild
                className="bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-purple-500/25 hover:scale-105 transform"
              >
                <a href="/Sanket_Chauhan_Resume.pdf" download>
                  <Download size={20} />
                  Download Resume
                </a>
              </Button>
            </div>

            {/* Social Links */}
            <div className="flex gap-6 justify-center lg:justify-start animate-slide-in-right" style={{ animationDelay: '0.8s' }}>
              <a 
                href="https://github.com/Sane219" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-full hover:bg-slate-700 hover:border-cyan-400 transition-all duration-300 hover:scale-110 transform hover:shadow-lg hover:shadow-cyan-400/25"
              >
                <Github size={24} className="text-cyan-400" />
              </a>
              
              <a 
                href="https://leetcode.com/u/Sanket6766/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-full hover:bg-slate-700 hover:border-purple-400 transition-all duration-300 hover:scale-110 transform hover:shadow-lg hover:shadow-purple-400/25"
              >
                <Code size={24} className="text-purple-400" />
              </a>
              
              <a 
                href="mailto:sanketchauhan0987@gmail.com"
                className="p-3 bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-full hover:bg-slate-700 hover:border-blue-400 transition-all duration-300 hover:scale-110 transform hover:shadow-lg hover:shadow-blue-400/25"
              >
                <Mail size={24} className="text-blue-400" />
              </a>
            </div>
          </div>

          {/* Profile Image */}
          <div className="flex justify-center lg:justify-end animate-scale-in" style={{ animationDelay: '1s' }}>
            <div className="relative">
              <div className="w-80 h-80 bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-2xl hover:shadow-cyan-500/50 transition-all duration-500">
                <div className="w-72 h-72 bg-slate-900 rounded-full flex items-center justify-center border-2 border-cyan-400/30">
                  <img 
                    src="https://i.postimg.cc/fyN35vTK/2025-05-16-14-05-31-5499.png"
                    alt="Sanket Chauhan"
                    className="w-64 h-64 rounded-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </div>
              </div>
              
              {/* Enhanced Floating elements */}
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full flex items-center justify-center animate-bounce shadow-lg shadow-cyan-400/50">
                <span className="text-2xl">🤖</span>
              </div>
              
              <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-gradient-to-r from-purple-400 to-pink-500 rounded-full flex items-center justify-center shadow-lg shadow-purple-400/50">
                <span className="text-xl animate-bounce">📊</span>
              </div>

              <div className="absolute top-1/2 -left-8 w-12 h-12 bg-gradient-to-r from-green-400 to-teal-500 rounded-full flex items-center justify-center animate-spin" style={{ animationDuration: '8s' }}>
                <span className="text-sm">⚡</span>
              </div>

              <div className="absolute top-1/4 -right-8 w-14 h-14 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center animate-bounce" style={{ animationDelay: '1.5s' }}>
                <span className="text-lg">💡</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Glow Effect */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-cyan-500/20 to-transparent"></div>
    </section>
  );
};

export default Hero;
