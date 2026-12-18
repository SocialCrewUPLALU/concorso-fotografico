import { useState } from 'react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Gallery from './pages/Gallery';
import Vote from './pages/Vote';
import AdminDashboard from './pages/AdminDashboard';
import Privacy from './pages/privacy';

export default function App() {
  const [currentView, setCurrentView] = useState('home');

  return (
    <div className="min-h-screen bg-[#F4EFE6] text-[#2C2623] flex flex-col">
      <Navbar currentView={currentView} setCurrentView={setCurrentView} />

      <main className="flex-grow">
        {currentView === 'home' && <Home setCurrentView={setCurrentView} />}
        {currentView === 'gallery' && <Gallery />}
        {currentView === 'vote' && <Vote />}
        {currentView === 'privacy' && <Privacy />}
        {currentView === 'admin' && <AdminDashboard />}
      </main>

      <footer className="bg-[#EAE0D5] border-t-2 border-[#2C2623] py-6 text-center text-sm text-[#4A3F35]">
        <p className="font-mono tracking-wide">
          Social Crew UPLALU - Concorso fotografico © 2026. Tutti i diritti riservati.
        </p>
        <div className="mt-2">
          <button
            onClick={() => setCurrentView('privacy')}
            className="text-[#B45309] hover:underline font-bold cursor-pointer"
          >
            Norme sulla Privacy
          </button>
        </div>
      </footer>
    </div>
  );
}