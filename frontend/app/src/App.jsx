import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { ClusterFeed } from './components/ClusterFeed';
import { HowItWorks } from './components/HowItWorks';
import { Statistics } from './components/Statistics';
import { Footer } from './components/Footer';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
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
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
