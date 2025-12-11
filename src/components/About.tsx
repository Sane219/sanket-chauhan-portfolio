
import { GraduationCap, Calendar, Briefcase, Award } from 'lucide-react';

const About = () => {
  const certifications = [
    'Power BI Data Modelling Basics',
    'ChatGPT Prompt Engineering',
    'Data Structures and Algorithms',
    'Google Analytics Certification'
  ];

  const achievements = [
    'LeetCode 50 Days Badge 2025',
    'Big Shot Mock Stock Competition',
    '229 LinkedIn Followers',
    'Multiple Open Source Projects'
  ];

  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            About Me
          </h2>
          <div className="w-20 h-1 bg-blue-600 mx-auto rounded-full"></div>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Biography & Experience */}
          <div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-6">
              Professional Summary
            </h3>
            <p className="text-lg text-gray-700 leading-relaxed mb-8">
              AI & Data Science student with hands-on experience in machine learning, deep learning, and full-stack development. 
              Skilled in Python, TensorFlow, and computer vision with proven ability to build production-ready solutions including 
              stock prediction models, real-time sign language interpreters, and tax calculation systems.
            </p>

            {/* Professional Experience */}
            <h3 className="text-2xl font-semibold text-gray-900 mb-6">
              Professional Experience
            </h3>
            
            <div className="space-y-6">
              {/* IBM */}
              <div className="bg-blue-50 p-6 rounded-lg border-l-4 border-blue-600">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-blue-600 rounded-lg">
                    <Briefcase className="text-white" size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-semibold text-gray-900">
                      Summer Trainee – AI Bots
                    </h4>
                    <p className="text-blue-600 font-medium mb-2">
                      IBM | Remote, Delhi, India
                    </p>
                    <div className="flex items-center gap-2 text-gray-600 mb-3">
                      <Calendar size={16} />
                      <span>Jul 2025 – Present</span>
                    </div>
                    <ul className="text-gray-600 text-sm space-y-1">
                      <li>• Engineered AI chatbots using IBM Watson and Python</li>
                      <li>• Fine-tuned transformer models (BERT, GPT) for dialogue</li>
                      <li>• Designed RESTful APIs for bot integration</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* CantiLever */}
              <div className="bg-purple-50 p-6 rounded-lg border-l-4 border-purple-600">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-purple-600 rounded-lg">
                    <Briefcase className="text-white" size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-semibold text-gray-900">
                      Data Science Intern
                    </h4>
                    <p className="text-purple-600 font-medium mb-2">
                      CantiLever.in | Remote, Delhi, India
                    </p>
                    <div className="flex items-center gap-2 text-gray-600 mb-3">
                      <Calendar size={16} />
                      <span>Jul 2025 – Present</span>
                    </div>
                    <ul className="text-gray-600 text-sm space-y-1">
                      <li>• Developed NLP pipelines for resume parsing</li>
                      <li>• Built ATS optimization engine using semantic matching</li>
                      <li>• Created Streamlit interface for dynamic optimization</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Education, Certifications & Achievements */}
          <div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-6">
              Education
            </h3>
            
            <div className="mb-8">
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
                      <span>2022 – 2026</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Certifications */}
            <h3 className="text-2xl font-semibold text-gray-900 mb-6">
              Certifications
            </h3>
            <div className="grid grid-cols-1 gap-3 mb-8">
              {certifications.map((cert, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border-l-4 border-green-500">
                  <Award size={20} className="text-green-600" />
                  <span className="text-gray-700 font-medium">{cert}</span>
                </div>
              ))}
            </div>

            {/* Achievements */}
            <h3 className="text-2xl font-semibold text-gray-900 mb-6">
              Achievements
            </h3>
            <div className="grid grid-cols-1 gap-3">
              {achievements.map((achievement, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg border-l-4 border-yellow-500">
                  <span className="text-xl">🏆</span>
                  <span className="text-gray-700 font-medium">{achievement}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
