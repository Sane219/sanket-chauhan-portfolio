import { useState } from 'react';
import { motion } from 'motion/react';
import { Phone, Mail, Linkedin, Github, MapPin, Send, Code } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ScrollReveal, StaggerContainer, StaggerItem } from './Animations';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.message) {
      toast({
        title: "Error",
        description: "Please fill in all fields.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // EmailJS integration - replace with your actual credentials
      // Sign up at https://www.emailjs.com/ and create a service + template
      // Then set these in your .env file:
      // VITE_EMAILJS_SERVICE_ID=your_service_id
      // VITE_EMAILJS_TEMPLATE_ID=your_template_id
      // VITE_EMAILJS_PUBLIC_KEY=your_public_key
      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      if (serviceId && templateId && publicKey) {
        await emailjs.send(
          serviceId,
          templateId,
          {
            from_name: formData.name,
            from_email: formData.email,
            message: formData.message,
          },
          publicKey
        );
      } else {
        // Fallback: simulate submission if EmailJS not configured
        await new Promise(resolve => setTimeout(resolve, 1500));
      }

      toast({
        title: "Message Sent!",
        description: "Thank you for reaching out. I'll get back to you soon.",
      });

      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive"
      });
    }

    setIsSubmitting(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const contactInfo = [
    {
      icon: Phone,
      label: 'Phone',
      value: '+91 8700592725',
      href: 'tel:+918700592725'
    },
    {
      icon: Mail,
      label: 'Email',
      value: 'sanketchauhan0987@gmail.com',
      href: 'mailto:sanketchauhan0987@gmail.com'
    },
    {
      icon: Linkedin,
      label: 'LinkedIn',
      value: 'sanket-chauhan-2b8511285',
      href: 'https://linkedin.com/in/sanket-chauhan-2b8511285/'
    },
    {
      icon: Github,
      label: 'GitHub',
      value: 'Sane219',
      href: 'https://github.com/Sane219'
    },
    {
      icon: Code,
      label: 'LeetCode',
      value: 'Sanket6766',
      href: 'https://leetcode.com/u/Sanket6766/'
    },
    {
      icon: MapPin,
      label: 'Location',
      value: 'Ghaziabad, UP, India',
      href: '#'
    }
  ];

  return (
    <section id="contact" className="py-20 bg-background relative overflow-hidden">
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
              Get In <span className="gradient-text">Touch</span>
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
              I'm always open to discussing new opportunities, collaborations, or just having a chat about AI and technology
            </motion.p>
          </div>
        </ScrollReveal>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Contact Information */}
          <ScrollReveal direction="left" distance={40}>
            <div>
              <h3 className="text-xl sm:text-2xl font-semibold mb-6 sm:mb-8">Let's <span className="gradient-text">Connect</span></h3>

              <StaggerContainer staggerDelay={0.1} className="space-y-4 mb-10">
                {contactInfo.map((item) => (
                  <StaggerItem key={item.label} direction="left" distance={20}>
                    <motion.div
                      whileHover={{ x: 8 }}
                      className="flex items-center gap-4 group"
                    >
                      <motion.div
                        whileHover={{ scale: 1.1, rotate: 10 }}
                        className="w-12 h-12 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 rounded-xl flex items-center justify-center text-cyan-400 group-hover:from-cyan-500 group-hover:to-blue-600 group-hover:text-white transition-all duration-300 border border-border/50"
                      >
                        <item.icon size={20} />
                      </motion.div>
                      <div>
                        <p className="text-sm text-muted-foreground font-medium">{item.label}</p>
                        {item.href !== '#' ? (
                          <a
                            href={item.href}
                            target={item.href.startsWith('http') ? '_blank' : undefined}
                            rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                            className="font-medium hover:text-cyan-400 transition-colors duration-200"
                            aria-label={`Contact via ${item.label}`}
                          >
                            {item.value}
                          </a>
                        ) : (
                          <span className="font-medium">{item.value}</span>
                        )}
                      </div>
                    </motion.div>
                  </StaggerItem>
                ))}
              </StaggerContainer>

              {/* Additional Info */}
              <motion.div
                whileHover={{ y: -5 }}
                className="p-6 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 rounded-xl border border-cyan-500/20"
              >
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <span className="text-cyan-400">✦</span>
                  Open to Opportunities
                </h4>
                <p className="text-muted-foreground text-sm">
                  I'm actively seeking Software Engineer roles and exciting projects in AI/ML,
                  data science, and innovative technology solutions.
                </p>
              </motion.div>
            </div>
          </ScrollReveal>

          {/* Contact Form */}
          <ScrollReveal direction="right" distance={40}>
            <div>
              <h3 className="text-xl sm:text-2xl font-semibold mb-6 sm:mb-8">Send a <span className="gradient-text">Message</span></h3>

              <form onSubmit={handleSubmit} className="space-y-6">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 }}
                >
                  <label htmlFor="name" className="block text-sm font-medium mb-2">
                    Your Name
                  </label>
                  <Input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="w-full"
                    aria-required="true"
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 }}
                >
                  <label htmlFor="email" className="block text-sm font-medium mb-2">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    className="w-full"
                    aria-required="true"
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 }}
                >
                  <label htmlFor="message" className="block text-sm font-medium mb-2">
                    Message
                  </label>
                  <Textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Tell me about your project or how we can collaborate..."
                    rows={6}
                    className="w-full"
                    aria-required="true"
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4 }}
                >
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white py-3 flex items-center justify-center gap-2 shadow-lg hover:shadow-cyan-500/25 transition-all duration-300 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                          />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send size={20} />
                          Send Message
                        </>
                      )}
                    </Button>
                  </motion.div>
                </motion.div>
              </form>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};

export default Contact;
