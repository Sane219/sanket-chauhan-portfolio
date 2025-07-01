
import { GraduationCap, Calendar } from 'lucide-react';

const About = () => {
  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            About Me
          </h2>
          <div className="w-20 h-1 bg-blue-600 mx-auto rounded-full"></div>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Biography */}
          <div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-6">
              My Journey
            </h3>
            <p className="text-lg text-gray-700 leading-relaxed mb-6">
              I am a third-year BTech student at Maharaja Agrasen Institute of Technology, Delhi, 
              specializing in Artificial Intelligence and Data Science. With a strong foundation in 
              Python, machine learning, and computer vision, I'm passionate about using data to solve 
              complex problems and drive innovation.
            </p>
            <p className="text-lg text-gray-700 leading-relaxed">
              My expertise spans across AI/ML model development, data analytics, and creating 
              intelligent solutions that make a real-world impact. I'm constantly learning and 
              exploring new technologies to stay at the forefront of this rapidly evolving field.
            </p>
          </div>

          {/* Education */}
          <div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-6">
              Education
            </h3>
            
            <div className="space-y-6">
              {/* BTech */}
              <div className="bg-blue-50 p-6 rounded-lg border-l-4 border-blue-600">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-blue-600 rounded-lg">
                    <GraduationCap className="text-white" size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-semibold text-gray-900">
                      BTech in Artificial Intelligence & Data Science
                    </h4>
                    <p className="text-blue-600 font-medium mb-2">
                      Maharaja Agrasen Institute of Technology, Delhi
                    </p>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar size={16} />
                      <span>2022 – Present</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Class XII */}
              <div className="bg-gray-50 p-6 rounded-lg border-l-4 border-gray-400">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-gray-600 rounded-lg">
                    <GraduationCap className="text-white" size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-semibold text-gray-900">
                      Class XII – CBSE
                    </h4>
                    <p className="text-gray-600 font-medium mb-2">
                      National Victor Public School
                    </p>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar size={16} />
                      <span>2009 – 2021</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
