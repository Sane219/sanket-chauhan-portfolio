import { Github, Mail, ArrowRight, Code, Download, Sparkles, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// ─── Particle Network Background ─────────────────────────────────────────────
const ParticleNetwork = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let particles: { x: number; y: number; vx: number; vy: number; radius: number }[] = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    const init = () => {
      resize();
      const count = Math.min(80, Math.floor((canvas.offsetWidth * canvas.offsetHeight) / 15000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.offsetWidth,
        y: Math.random() * canvas.offsetHeight,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 0.5,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;

      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.6)';
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(6, 182, 212, ${0.15 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      });

      animationId = requestAnimationFrame(draw);
    };

    init();
    draw();
    window.addEventListener('resize', init);
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', init);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full opacity-40"
      style={{ zIndex: 1 }}
    />
  );
};

// ─── Mouse Spotlight ─────────────────────────────────────────────────────────
const MouseSpotlight = () => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(6, 182, 212, 0.06), transparent 40%)`,
        zIndex: 2,
      }}
    />
  );
};

// ─── Cycling Roles ───────────────────────────────────────────────────────────
const roles = [
  { text: 'AI & Data Science Student', color: 'from-cyan-400 to-blue-500' },
  { text: 'Machine Learning Engineer', color: 'from-purple-400 to-pink-500' },
  { text: 'Full-Stack Developer', color: 'from-green-400 to-teal-500' },
  { text: 'DevOps & Cloud Engineer', color: 'from-orange-400 to-red-500' },
];

const CyclingRoles = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % roles.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative h-8 sm:h-10 overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.span
          key={currentIndex}
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -30, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
          className={`absolute inset-0 text-xl sm:text-2xl font-semibold bg-gradient-to-r ${roles[currentIndex].color} bg-clip-text text-transparent`}
        >
          {roles[currentIndex].text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
};

// ─── Tech Marquee ────────────────────────────────────────────────────────────
const TechMarquee = () => {
  const techs = ['Python', 'TypeScript', 'TensorFlow', 'React', 'NestJS', 'Docker', 'Kubernetes', 'Kafka', 'OpenCV', 'MongoDB', 'Streamlit', 'BERT', 'GPT', 'vLLM', 'MediaPipe', 'CI/CD'];

  return (
    <div className="absolute bottom-20 left-0 right-0 overflow-hidden opacity-30">
      <motion.div
        animate={{ x: [0, -1200] }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        className="flex gap-8 whitespace-nowrap"
      >
        {[...techs, ...techs].map((tech, i) => (
          <span key={i} className="text-sm font-mono text-cyan-400/50">
            {tech}
          </span>
        ))}
      </motion.div>
    </div>
  );
};

// ─── Hero Component ──────────────────────────────────────────────────────────
const Hero = () => {
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) element.scrollIntoView({ behavior: 'smooth' });
  };

  const orbitItems = useMemo(() => [
    { emoji: '🧠', size: 'w-10 h-10', duration: 15, delay: 0 },
    { emoji: '⚡', size: 'w-8 h-8', duration: 12, delay: -3 },
    { emoji: '🚀', size: 'w-9 h-9', duration: 18, delay: -6 },
    { emoji: '💻', size: 'w-7 h-7', duration: 14, delay: -9 },
  ], []);

  return (
    <section id="home" className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 pt-16 relative overflow-hidden">
      {/* Background Layers */}
      <div className="absolute inset-0 bg-grid opacity-20" style={{ zIndex: 0 }} />
      <ParticleNetwork />
      <MouseSpotlight />

      {/* Ambient Glow Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.08, 0.15, 0.08] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 -left-20 w-[500px] h-[500px] bg-cyan-500/20 rounded-full blur-[120px]"
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.06, 0.12, 0.06] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 3 }}
          className="absolute bottom-1/4 -right-20 w-[500px] h-[500px] bg-purple-500/20 rounded-full blur-[120px]"
        />
        <motion.div
          animate={{ scale: [1, 1.4, 1], opacity: [0.05, 0.1, 0.05] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 6 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-blue-500/15 rounded-full blur-[100px]"
        />
      </div>

      <TechMarquee />

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          {/* Left: Text Content */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-center lg:text-left order-2 lg:order-1"
          >
            {/* Availability Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-medium mb-6 backdrop-blur-sm"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-400"></span>
              </span>
              Available for opportunities
            </motion.div>

            {/* Name */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7 }}
              className="text-4xl sm:text-5xl lg:text-7xl font-black text-white mb-4 leading-tight"
            >
              Hi, I'm
              <br />
              <span className="relative inline-block">
                <span className="gradient-text">Sanket</span>
                <motion.span
                  className="absolute -bottom-2 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 1, duration: 0.8 }}
                />
              </span>
            </motion.h1>

            {/* Cycling Roles */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="mb-6"
            >
              <CyclingRoles />
            </motion.div>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="text-base sm:text-lg text-gray-400 mb-8 max-w-xl mx-auto lg:mx-0 leading-relaxed"
            >
              Building production-ready solutions at the intersection of{' '}
              <span className="text-cyan-400 font-medium">AI/ML</span>,{' '}
              <span className="text-purple-400 font-medium">full-stack engineering</span>, and{' '}
              <span className="text-green-400 font-medium">DevOps</span>. Currently reducing API latency by 45% at Codeacious.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.6 }}
              className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start mb-8"
            >
              <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={() => scrollToSection('portfolio')}
                  className="group relative bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-8 py-6 rounded-xl font-semibold shadow-xl shadow-cyan-500/20 overflow-hidden"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <span className="relative flex items-center gap-2">
                    View My Work
                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </Button>
              </motion.div>

              <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = `${import.meta.env.BASE_URL}Sanket_Chauhan_Resume.pdf`;
                    link.download = 'Sanket_Chauhan_Resume.pdf';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  variant="outline"
                  className="group border-2 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400/50 px-8 py-6 rounded-xl font-semibold backdrop-blur-sm"
                >
                  <Download size={18} className="group-hover:translate-y-0.5 transition-transform" />
                  Resume
                </Button>
              </motion.div>
            </motion.div>

            {/* Social Links */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="flex gap-4 justify-center lg:justify-start"
            >
              {[
                { icon: Github, href: 'https://github.com/Sane219', label: 'GitHub', glow: 'hover:shadow-cyan-400/30' },
                { icon: Code, href: 'https://leetcode.com/u/Sanket6766/', label: 'LeetCode', glow: 'hover:shadow-purple-400/30' },
                { icon: Mail, href: 'mailto:sanketchauhan0987@gmail.com', label: 'Email', glow: 'hover:shadow-blue-400/30' },
              ].map((social) => (
                <motion.a
                  key={social.label}
                  href={social.href}
                  target={social.href.startsWith('http') ? '_blank' : undefined}
                  rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  whileHover={{ scale: 1.15, y: -5 }}
                  whileTap={{ scale: 0.9 }}
                  className={`p-3 bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl hover:bg-white/10 hover:border-cyan-500/30 transition-all duration-300 hover:shadow-lg ${social.glow}`}
                  aria-label={`Visit ${social.label} profile`}
                >
                  <social.icon size={22} className="text-gray-300 hover:text-cyan-400 transition-colors" />
                </motion.a>
              ))}
            </motion.div>
          </motion.div>

          {/* Right: Profile Image with Orbit */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="flex justify-center lg:justify-end order-1 lg:order-2"
          >
            <div className="relative">
              {/* Outer Glow Ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 -m-4 sm:-m-6 w-[calc(100%+32px)] sm:w-[calc(100%+48px)] h-[calc(100%+32px)] sm:h-[calc(100%+48px)] rounded-full border border-dashed border-cyan-500/20"
              />

              {/* Orbiting Items */}
              {orbitItems.map((item, index) => (
                <motion.div
                  key={index}
                  className="absolute"
                  style={{
                    top: '50%',
                    left: '50%',
                    marginTop: `-${parseInt(item.size.split(' ')[1]) / 2}px`,
                    marginLeft: `-${parseInt(item.size.split(' ')[1]) / 2}px`,
                  }}
                  animate={{
                    rotate: 360,
                  }}
                  transition={{
                    duration: item.duration,
                    repeat: Infinity,
                    ease: "linear",
                    delay: item.delay,
                  }}
                >
                  <motion.div
                    className={`${item.size} bg-slate-900/80 backdrop-blur-sm border border-white/10 rounded-xl flex items-center justify-center shadow-lg`}
                    style={{
                      transform: `rotate(${-360}deg) translateX(140px)`,
                    }}
                    animate={{
                      y: [0, -8, 0],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: index * 0.5,
                    }}
                  >
                    <span className="text-lg">{item.emoji}</span>
                  </motion.div>
                </motion.div>
              ))}

              {/* Profile Image Container */}
              <motion.div
                whileHover={{ scale: 1.03 }}
                className="relative w-48 h-48 sm:w-64 sm:h-64 md:w-72 md:h-72 lg:w-80 lg:h-80"
              >
                {/* Gradient Border */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 p-[3px] shadow-2xl shadow-cyan-500/20">
                  <div className="w-full h-full rounded-full bg-slate-950 p-1">
                    <img
                      src="https://i.postimg.cc/fyN35vTK/2025-05-16-14-05-31-5499.png"
                      alt="Sanket Chauhan"
                      className="w-full h-full rounded-full object-cover"
                      loading="eager"
                    />
                  </div>
                </div>

                {/* Floating Badge */}
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-slate-900/90 backdrop-blur-sm border border-cyan-500/30 rounded-full shadow-lg"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-cyan-400" />
                    <span className="text-xs font-medium text-cyan-400">AI Engineer</span>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 1 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
      >
        <motion.button
          onClick={() => scrollToSection('about')}
          className="flex flex-col items-center gap-2 text-gray-500 hover:text-cyan-400 transition-colors"
          aria-label="Scroll to about section"
        >
          <span className="text-xs font-medium tracking-widest uppercase">Scroll</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <ChevronDown size={20} />
          </motion.div>
        </motion.button>
      </motion.div>
    </section>
  );
};

export default Hero;
