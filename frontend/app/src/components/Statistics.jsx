import { useEffect, useRef, useState } from 'react';
import { FileText, Layers, Newspaper, TrendingUp } from 'lucide-react';
import { mockClusters, statsData } from '../data/mockClusters';

function useAnimatedCounter(end, duration = 2000, start = false) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!start) return;

    let startTime = null;
    let animationId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      
      const easeOut = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      
      setCount(Math.floor(easeOut * end));

      if (progress < 1) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animationId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationId);
  }, [end, duration, start]);

  return count;
}

function StatCard({ icon: Icon, value, label, color, delay, isVisible }) {
  const animatedValue = useAnimatedCounter(value, 2000, isVisible);

  return (
    <div 
      className={`p-6 rounded-xl border border-white/10 bg-white/5 transition-all duration-700 hover:bg-white/10 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div className={`w-12 h-12 rounded-lg ${color} flex items-center justify-center mb-4`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div className="stat-number text-3xl text-white mb-1">
        {animatedValue.toLocaleString()}
      </div>
      <div className="text-sm text-white/50">{label}</div>
    </div>
  );
}

export function Statistics() {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.3 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const allSources = new Set(mockClusters.flatMap(c => c.sources));
  const uniqueSourcesCount = allSources.size;
  const totalArticles = mockClusters.reduce((acc, cluster) => acc + cluster.article_count, 0);

  return (
    <section 
      id="stats" 
      ref={sectionRef}
      className="py-24 relative"
    >
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-dark via-dark-card/50 to-dark pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 
            className={`font-serif text-4xl sm:text-5xl text-white mb-4 transition-all duration-700 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            Analyse en Chiffres
          </h2>
          <p 
            className={`text-white/60 text-lg transition-all duration-700 delay-100 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            Métriques temps réel de notre moteur IA
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={Layers}
            value={statsData.totalClusters}
            label="Clusters Actifs"
            color="bg-blue-500/20"
            delay={200}
            isVisible={isVisible}
          />
          <StatCard
            icon={FileText}
            value={totalArticles}
            label="Articles Analysés"
            color="bg-emerald-500/20"
            delay={350}
            isVisible={isVisible}
          />
          <StatCard
            icon={Newspaper}
            value={uniqueSourcesCount}
            label="Sources Suivies"
            color="bg-purple-500/20"
            delay={500}
            isVisible={isVisible}
          />
          <StatCard
            icon={TrendingUp}
            value={statsData.activeNow}
            label="Clusters en cours"
            color="bg-orange-500/20"
            delay={650}
            isVisible={isVisible}
          />
        </div>

        {/* Topic Distribution */}
        <div 
          className={`mt-12 p-6 rounded-xl border border-white/10 bg-white/5 transition-all duration-700 delay-700 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <h3 className="label-text text-white/40 mb-4">RÉPARTITION PAR THÈME</h3>
          <div className="flex flex-wrap gap-3">
            {Array.from(new Set(mockClusters.map(c => c.topic_label))).map((topic) => {
              const count = mockClusters.filter(c => c.topic_label === topic).length;
              const percentage = Math.round((count / mockClusters.length) * 100);
              return (
                <div 
                  key={topic}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-lg"
                >
                  <span className="text-white font-medium">{topic}</span>
                  <span className="text-white/40 text-sm">{percentage}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
