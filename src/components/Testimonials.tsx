import { motion } from 'motion/react';
import { Quote, Star } from 'lucide-react';
import { ScrollReveal, StaggerContainer, StaggerItem } from './Animations';

const Testimonials = () => {
  const testimonials = [
    {
      name: 'Dr. Rajesh Kumar',
      role: 'Professor, MAIT',
      text: 'Sanket consistently demonstrates exceptional problem-solving skills and a deep understanding of AI concepts. His projects showcase both technical excellence and creative thinking.',
      rating: 5,
    },
    {
      name: 'Priya Sharma',
      role: 'Senior Data Scientist, IBM',
      text: 'During his internship, Sanket showed remarkable ability to quickly grasp complex ML concepts and deliver production-ready solutions. His work on AI chatbots was impressive.',
      rating: 5,
    },
    {
      name: 'Amit Verma',
      role: 'Tech Lead, CantiLever',
      text: 'Sanket\'s NLP pipeline for resume parsing significantly improved our ATS system. His attention to detail and ability to work independently made him a valuable team member.',
      rating: 5,
    },
  ];

  return (
    <section id="testimonials" className="py-20 bg-background relative overflow-hidden">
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
              What People <span className="gradient-text">Say</span>
            </motion.h2>
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              className="w-20 h-1 bg-gradient-to-r from-cyan-500 to-purple-600 mx-auto rounded-full"
            />
          </div>
        </ScrollReveal>

        <StaggerContainer staggerDelay={0.15} className="grid md:grid-cols-3 gap-6">
          {testimonials.map((testimonial) => (
            <StaggerItem key={testimonial.name}>
              <motion.div
                whileHover={{ y: -8, transition: { duration: 0.3 } }}
                className="bg-card p-6 rounded-2xl border border-border/50 shadow-md hover:shadow-xl transition-all duration-300 relative group"
              >
                <Quote className="absolute top-4 right-4 w-8 h-8 text-cyan-500/20 group-hover:text-cyan-500/40 transition-colors duration-300" />

                <div className="flex gap-1 mb-4">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star key={i} size={16} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>

                <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                  "{testimonial.text}"
                </p>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
                    {testimonial.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{testimonial.name}</p>
                    <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                  </div>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
};

export default Testimonials;
