import { useEffect, useRef, useState } from 'react';
import { Radar, Network, ShieldCheck, LayoutGrid } from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Surveillance Continue',
    description: 'Notre IA scanne plus de 200 sources d\'information marocaines, blogs et réseaux sociaux en temps réel, collectant les articles au fur et à mesure qu\'ils apparaissent à travers le royaume.',
    icon: Radar,
    color: 'from-blue-500/20 to-blue-600/10',
    borderColor: 'border-blue-500/30',
  },
  {
    number: '02',
    title: 'Regroupement Intelligent',
    description: 'Les algorithmes NLP de type BERTopic regroupent automatiquement les articles similaires en clusters, identifiant quelles histoires sont couvertes par plusieurs sources.',
    icon: Network,
    color: 'from-purple-500/20 to-purple-600/10',
    borderColor: 'border-purple-500/30',
  },
  {
    number: '03',
    title: 'Scoring de Crédibilité',
    description: 'Chaque article est analysé pour son autorité de source, ses patterns d\'écriture, sa cohérence factuelle et sa vérification croisée.',
    icon: ShieldCheck,
    color: 'from-green-500/20 to-green-600/10',
    borderColor: 'border-green-500/30',
  },
  {
    number: '04',
    title: 'Vue Unifiée',
    description: 'Visualisez la couverture complète avec les indicateurs de crédibilité, la visualisation des biais et les résumés générés par IA—tout en un seul endroit.',
    icon: LayoutGrid,
    color: 'from-orange-500/20 to-orange-600/10',
    borderColor: 'border-orange-500/30',
  },
];

export function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section 
      id="how-it-works" 
      ref={sectionRef}
      className="py-24 relative overflow-hidden"
    >
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-dark via-dark-secondary/30 to-dark pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 
            className={`font-serif text-4xl sm:text-5xl text-white mb-4 transition-all duration-700 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            Comment fonctionne Moroccan News AI
          </h2>
          <p 
            className={`text-white/60 text-lg transition-all duration-700 delay-100 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            Quatre étapes pour une information claire et complète
          </p>
        </div>

        {/* Progress Indicator - Desktop */}
        <div className="hidden lg:flex justify-center mb-12">
          <div className="flex items-center gap-4">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center">
                <button
                  onClick={() => setActiveStep(index)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm transition-all ${
                    index <= activeStep
                      ? 'bg-white text-black'
                      : 'bg-white/10 text-white/50 border border-white/20'
                  } ${index === activeStep ? 'ring-2 ring-white/30 ring-offset-2 ring-offset-dark' : ''}`}
                >
                  {step.number}
                </button>
                {index < steps.length - 1 && (
                  <div className={`w-16 h-0.5 mx-2 transition-all ${
                    index < activeStep ? 'bg-white' : 'bg-white/20'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left: Active Step Detail */}
          <div 
            className={`transition-all duration-700 delay-200 ${
              isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'
            }`}
          >
            <div 
              className={`relative p-8 rounded-2xl border bg-gradient-to-br ${steps[activeStep].color} ${steps[activeStep].borderColor} transition-all duration-500`}
            >
              {/* Step Number */}
              <div className="absolute -top-4 -left-4 w-12 h-12 bg-white text-black rounded-xl flex items-center justify-center font-display font-bold text-lg shadow-lg">
                {steps[activeStep].number}
              </div>

              {/* Icon */}
              <div className="w-16 h-16 bg-white/10 rounded-xl flex items-center justify-center mb-6">
                {(() => {
                  const IconComponent = steps[activeStep].icon;
                  return <IconComponent className="w-8 h-8 text-white" />;
                })()}
              </div>

              {/* Content */}
              <h3 className="font-serif text-2xl text-white mb-4">
                {steps[activeStep].title}
              </h3>
              <p className="text-white/70 leading-relaxed">
                {steps[activeStep].description}
              </p>
            </div>
          </div>

          {/* Right: Step Navigation */}
          <div className="space-y-4">
            {steps.map((step, index) => (
              <button
                key={step.number}
                onClick={() => setActiveStep(index)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-300 ${
                  index === activeStep
                    ? `bg-white/10 ${step.borderColor}`
                    : 'bg-transparent border-white/10 hover:bg-white/5 hover:border-white/20'
                } ${
                  isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'
                }`}
                style={{ transitionDelay: `${300 + index * 100}ms` }}
              >
                <div className="flex items-center gap-4">
                  <span className={`font-display font-bold text-sm ${
                    index === activeStep ? 'text-white' : 'text-white/40'
                  }`}>
                    {step.number}
                  </span>
                  <span className={`font-medium ${
                    index === activeStep ? 'text-white' : 'text-white/60'
                  }`}>
                    {step.title}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Step Cards */}
        <div className="lg:hidden mt-12 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className={`p-6 rounded-xl border border-white/10 bg-white/5 transition-all duration-500 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ transitionDelay: `${400 + index * 100}ms` }}
            >
              <div className="flex items-center gap-3 mb-4">
                <span className="font-display font-bold text-sm text-white/40">
                  {step.number}
                </span>
                {(() => {
                  const IconComponent = step.icon;
                  return <IconComponent className="w-5 h-5 text-white/60" />;
                })()}
              </div>
              <h4 className="font-medium text-white mb-2">{step.title}</h4>
              <p className="text-sm text-white/50 line-clamp-2">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
