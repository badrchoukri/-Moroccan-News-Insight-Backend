import { useEffect, useRef } from 'react';
import { ArrowRight, Play, Activity } from 'lucide-react';
import { mockClusters, statsData } from '../data/mockClusters';

function FloatingShape({ className, delay = 0 }) {
  return (
    <div 
      className={`absolute rounded-full opacity-[0.03] animate-float ${className}`}
      style={{ animationDelay: `${delay}s` }}
    />
  );
}

function Particle({ className, delay = 0 }) {
  return (
    <div 
      className={`absolute rounded-full bg-white/10 ${className}`}
      style={{ 
        animation: `float ${8 + Math.random() * 4}s ease-in-out infinite`,
        animationDelay: `${delay}s`
      }}
    />
  );
}

export function Hero() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const draw = () => {
      time += 0.005;
      
      const gradient = ctx.createRadialGradient(
        canvas.width * (0.5 + Math.sin(time) * 0.2),
        canvas.height * (0.3 + Math.cos(time * 0.7) * 0.1),
        0,
        canvas.width * 0.5,
        canvas.height * 0.5,
        canvas.width * 0.8
      );

      gradient.addColorStop(0, 'rgba(26, 26, 46, 0.5)');
      gradient.addColorStop(0.5, 'rgba(15, 15, 25, 0.3)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = 'rgba(0, 0, 0, 0.02)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      animationId = requestAnimationFrame(draw);
    };

    resize();
    draw();

    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const totalArticles = mockClusters.reduce((acc, cluster) => acc + cluster.article_count, 0);
  const allSources = new Set(mockClusters.flatMap(c => c.sources));

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Animated Canvas Background */}
      <canvas 
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ opacity: 0.8 }}
      />

      {/* Floating Geometric Shapes */}
      <FloatingShape className="w-[400px] h-[400px] border border-white/10 top-20 -left-20" delay={0} />
      <FloatingShape className="w-[300px] h-[300px] border border-white/10 bottom-40 right-10" delay={2} />
      <FloatingShape className="w-[200px] h-[200px] bg-white/5 top-1/3 right-1/4" delay={4} />
      <FloatingShape className="w-[150px] h-[150px] border border-white/10 bottom-20 left-1/4" delay={1} />
      <FloatingShape className="w-[100px] h-[100px] bg-white/5 top-1/4 right-1/3" delay={3} />

      {/* Particles */}
      <Particle className="w-1 h-1 top-1/4 left-1/4" delay={0} />
      <Particle className="w-1.5 h-1.5 top-1/3 right-1/3" delay={1} />
      <Particle className="w-1 h-1 bottom-1/3 left-1/3" delay={2} />
      <Particle className="w-2 h-2 top-1/2 right-1/4" delay={3} />
      <Particle className="w-1 h-1 bottom-1/4 right-1/2" delay={4} />

      {/* Gradient Overlay */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(135deg, rgba(0,0,0,0.9) 0%, rgba(20,20,30,0.5) 50%, rgba(0,0,0,0.9) 100%)'
        }}
      />

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center pt-20">
        {/* Live Indicator */}
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full mb-8 opacity-0 animate-fade-in-up">
          <Activity className="w-4 h-4 text-reliable live-dot" />
          <span className="text-sm text-white/70">{statsData.activeNow} clusters actifs en ce moment</span>
        </div>

        {/* Label */}
        <div 
          className="label-text text-white/50 mb-4 opacity-0 animate-fade-in-up"
          style={{ animationDelay: '100ms' }}
        >
          INTELLIGENCE ARTIFICIELLE POUR L'INFO
        </div>

        {/* Headline */}
        <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl text-white mb-6 leading-tight">
          <span 
            className="block opacity-0 animate-fade-in-up"
            style={{ animationDelay: '200ms' }}
          >
            Tous les angles.
          </span>
          <span 
            className="block opacity-0 animate-fade-in-up"
            style={{ animationDelay: '300ms' }}
          >
            Toute la vérité.
          </span>
        </h1>

        {/* Subheadline */}
        <p 
          className="text-lg sm:text-xl text-white/60 max-w-2xl mx-auto mb-10 leading-relaxed opacity-0 animate-fade-in-up"
          style={{ animationDelay: '400ms' }}
        >
          Moroccan News AI regroupe les articles par événement et analyse leur crédibilité 
          en temps réel pour vous donner une vision complète de l'actualité.
        </p>

        {/* CTA Buttons */}
        <div 
          className="flex flex-col sm:flex-row items-center justify-center gap-4 opacity-0 animate-fade-in-up"
          style={{ animationDelay: '500ms' }}
        >
          <a 
            href="#clusters"
            className="btn-primary flex items-center gap-2 text-base"
          >
            Explorer les Clusters
            <ArrowRight className="w-4 h-4" />
          </a>
          <button className="btn-secondary flex items-center gap-2 text-base">
            <Play className="w-4 h-4" />
            Voir comment ça marche
          </button>
        </div>

        {/* Stats Preview */}
        <div 
          className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto opacity-0 animate-fade-in-up"
          style={{ animationDelay: '600ms' }}
        >
          <div className="text-center">
            <div className="stat-number text-3xl text-white mb-1">{totalArticles}</div>
            <div className="text-xs text-white/50">Articles analysés</div>
          </div>
          <div className="text-center">
            <div className="stat-number text-3xl text-white mb-1">{mockClusters.length}</div>
            <div className="text-xs text-white/50">Clusters actifs</div>
          </div>
          <div className="text-center">
            <div className="stat-number text-3xl text-reliable mb-1">{allSources.size}</div>
            <div className="text-xs text-white/50">Sources suivies</div>
          </div>
        </div>
      </div>

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-dark to-transparent pointer-events-none" />
    </section>
  );
}
