
import { Code, Brain, BarChart3, Settings } from 'lucide-react';

const Skills = () => {
  const skillCategories = [
    {
      title: 'Programming',
      icon: <Code size={32} />,
      skills: ['Python', 'Java', 'C++', 'SQL'],
      color: 'blue'
    },
    {
      title: 'AI/ML',
      icon: <Brain size={32} />,
      skills: ['TensorFlow', 'Keras', 'CNN', 'NLP'],
      color: 'purple'
    },
    {
      title: 'Data Science',
      icon: <BarChart3 size={32} />,
      skills: ['Machine Learning', 'Computer Vision', 'LSTM', 'Scikit-learn'],
      color: 'green'
    },
    {
      title: 'Tools & Platforms',
      icon: <Settings size={32} />,
      skills: ['IBM Watson', 'Streamlit', 'REST APIs', 'GitHub'],
      color: 'orange'
    }
  ];

  const getColorClasses = (color: string) => {
    const colorMap: { [key: string]: string } = {
      blue: 'bg-blue-100 text-blue-600 border-blue-200',
      purple: 'bg-purple-100 text-purple-600 border-purple-200',
      green: 'bg-green-100 text-green-600 border-green-200',
      orange: 'bg-orange-100 text-orange-600 border-orange-200'
    };
    return colorMap[color] || colorMap.blue;
  };

  return (
    <section id="skills" className="py-20 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Skills & Expertise
          </h2>
          <div className="w-20 h-1 bg-blue-600 mx-auto rounded-full"></div>
          <p className="text-lg text-gray-600 mt-6 max-w-2xl mx-auto">
            A comprehensive toolkit for building intelligent solutions and data-driven applications
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {skillCategories.map((category, index) => (
            <div 
              key={category.title}
              className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2"
            >
              <div className={`w-16 h-16 rounded-lg flex items-center justify-center mb-6 ${getColorClasses(category.color)}`}>
                {category.icon}
              </div>
              
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                {category.title}
              </h3>
              
              <div className="space-y-3">
                {category.skills.map((skill, skillIndex) => (
                  <div 
                    key={skill}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                  >
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    <span className="text-gray-700 font-medium">{skill}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Services Section */}
        <div className="mt-20">
          <h3 className="text-2xl font-bold text-gray-900 text-center mb-12">
            Services I Offer
          </h3>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: 'AI/ML Model Development',
                description: 'LSTM, CNN models with TensorFlow & Keras',
                icon: '🤖'
              },
              {
                title: 'NLP & Text Processing',
                description: 'Resume parsing, semantic matching, BERT/GPT',
                icon: '📝'
              },
              {
                title: 'Computer Vision',
                description: 'Real-time detection with MediaPipe & OpenCV',
                icon: '👁️'
              },
              {
                title: 'AI Chatbots',
                description: 'IBM Watson bots with intent recognition',
                icon: '💬'
              }
            ].map((service, index) => (
              <div 
                key={service.title}
                className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300"
              >
                <div className="text-3xl mb-4">{service.icon}</div>
                <h4 className="font-semibold text-gray-900 mb-2">{service.title}</h4>
                <p className="text-gray-600 text-sm">{service.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Skills;
