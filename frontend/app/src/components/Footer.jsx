import { useState } from 'react';
import { Twitter, Linkedin, Github, Send, Sparkles } from 'lucide-react';

const productLinks = [
  { label: 'Fonctionnalités', href: '#' },
  { label: 'Clusters', href: '#clusters' },
  { label: 'Analyse', href: '#stats' },
  { label: 'API', href: '#' },
];

const companyLinks = [
  { label: 'À propos', href: '#' },
  { label: 'Méthodologie', href: '#how-it-works' },
  { label: 'Confidentialité', href: '#' },
  { label: 'Conditions', href: '#' },
];

const socialLinks = [
  { icon: Twitter, href: '#', label: 'Twitter' },
  { icon: Linkedin, href: '#', label: 'LinkedIn' },
  { icon: Github, href: '#', label: 'GitHub' },
];

export function Footer() {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setIsSubscribed(true);
      setEmail('');
      setTimeout(() => setIsSubscribed(false), 3000);
    }
  };

  return (
    <footer className="relative pt-24 pb-8 overflow-hidden">
      {/* Background Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        <span className="text-[400px] font-display font-bold text-white/[0.02] select-none">
          MNAI
        </span>
      </div>

      {/* Floating Shapes */}
      <div className="absolute top-20 left-10 w-32 h-32 border border-white/5 rounded-full animate-float opacity-50" />
      <div className="absolute bottom-40 right-20 w-24 h-24 bg-white/[0.02] rounded-full animate-float opacity-50" style={{ animationDelay: '2s' }} />

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <a href="#" className="inline-block mb-4">
              <span className="font-display font-bold text-xl text-gradient">
                MOROCCAN NEWS AI
              </span>
            </a>
            <p className="text-white/50 text-sm mb-6 leading-relaxed">
              Intelligence artificielle pour l'information au Maroc. Tous les angles, toute la vérité.
            </p>
            
            {/* Social Links */}
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all hover:scale-110"
                  aria-label={social.label}
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="label-text text-white mb-4">Produit</h4>
            <ul className="space-y-3">
              {productLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-white/50 hover:text-white text-sm transition-all hover:translate-x-1 inline-block"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="label-text text-white mb-4">Entreprise</h4>
            <ul className="space-y-3">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-white/50 hover:text-white text-sm transition-all hover:translate-x-1 inline-block"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="label-text text-white mb-4">Restez informé</h4>
            <p className="text-white/50 text-sm mb-4">
              Recevez les derniers clusters et analyses directement dans votre boîte mail.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Votre email"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/30 text-sm focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 transition-all"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-3 bg-white text-black rounded-lg hover:bg-white/90 transition-all hover:scale-105 flex items-center justify-center"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            {isSubscribed && (
              <p className="text-reliable text-sm mt-2 flex items-center gap-1">
                <Sparkles className="w-4 h-4" />
                Merci pour votre inscription !
              </p>
            )}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-white/10 pt-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-white/40 text-sm">
              © 2024 Moroccan News AI. Tous droits réservés.
            </p>
            <div className="flex items-center gap-6">
              <a href="#" className="text-white/40 hover:text-white text-sm transition-colors">
                Politique de confidentialité
              </a>
              <a href="#" className="text-white/40 hover:text-white text-sm transition-colors">
                Conditions d'utilisation
              </a>
              <a href="#" className="text-white/40 hover:text-white text-sm transition-colors">
                Cookies
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
