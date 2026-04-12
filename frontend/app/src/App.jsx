import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { ClusterFeed } from './components/ClusterFeed';
import { HowItWorks } from './components/HowItWorks';
import { Statistics } from './components/Statistics';
import { Footer } from './components/Footer';
import './index.css';

function App() {
  return (
    <div className="min-h-screen bg-dark text-white">
      <Navigation />
      <main>
        <Hero />
        <ClusterFeed />
        <HowItWorks />
        <Statistics />
      </main>
      <Footer />
    </div>
  );
}

export default App;
