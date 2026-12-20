import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { EventConfig, OrganizerDrawSession, ParticipantInput } from './types';
import { createEncryptedDraw } from './lib/crypto';
import { Navbar } from './components/Navbar';
import { LandingView } from './components/LandingView';
import { CreateWizard } from './components/CreateWizard';
import { OrganizerDashboard } from './components/OrganizerDashboard';
import { RevealView } from './components/RevealView';

const STORAGE_KEY = 'sobre_secreto_last_session_v1';

interface ParsedRoute {
  view: 'home' | 'create' | 'panel' | 'reveal';
  encodedDraw?: string;
  participantIndex?: number | null;
  code?: string | null;
}

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#/, '') || '/';
  if (clean.startsWith('/crear')) {
    return { view: 'create' };
  }
  if (clean.startsWith('/panel')) {
    return { view: 'panel' };
  }
  if (clean.startsWith('/s/')) {
    const rest = clean.slice(3);
    const [encodedDraw, queryStr] = rest.split('?');
    let participantIndex: number | null = null;
    let code: string | null = null;
    if (queryStr) {
      const params = new URLSearchParams(queryStr);
      const pVal = params.get('p');
      if (pVal !== null && /^\d+$/.test(pVal)) {
        participantIndex = Number(pVal);
      }
      code = params.get('k');
    }
    return {
      view: 'reveal',
      encodedDraw: encodedDraw || '',
      participantIndex,
      code,
    };
  }
  return { view: 'home' };
}

function loadSavedSession(): OrganizerDrawSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OrganizerDrawSession;
    if (!parsed?.drawId || !parsed?.encodedDraw || !Array.isArray(parsed?.invites)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function App() {
  const [route, setRoute] = useState<ParsedRoute>(() => parseHashRoute(window.location.hash));
  const [savedSession, setSavedSession] = useState<OrganizerDrawSession | null>(() =>
    loadSavedSession()
  );
  const [relaxedMutualPairs, setRelaxedMutualPairs] = useState(false);
  const [demoSession, setDemoSession] = useState<OrganizerDrawSession | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const persistSession = useCallback((session: OrganizerDrawSession | null) => {
    setSavedSession(session);
    try {
      if (session) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const navigate = useCallback((target: 'home' | 'create' | 'panel') => {
    const targetHash = target === 'home' ? '#/' : target === 'create' ? '#/crear' : '#/panel';
    if (window.location.hash === targetHash) {
      setRoute(parseHashRoute(targetHash));
    } else {
      window.location.hash = targetHash;
    }
  }, []);

  const handleDrawComplete = (session: OrganizerDrawSession, relaxed: boolean) => {
    setRelaxedMutualPairs(relaxed);
    persistSession(session);
    navigate('panel');
  };

  const handleLaunchDemo = async () => {
    setDemoLoading(true);
    try {
      const demoEvent: EventConfig = {
        title: 'Intercambio de Demostración',
        date: '2026-12-24',
        time: '20:30',
        location: 'Casa de la Familia',
        budgetMin: '80',
        budgetMax: '150',
        currency: 'Bs',
        rules: 'Regalo envuelto con una pista divertida en la tarjeta.',
        organizerName: 'Sofía',
        theme: 'festivo',
        avoidMutualPairs: true,
      };
      const demoPeople: ParticipantInput[] = [
        { id: 'd1', name: 'Sofía', wishlist: 'Café de especialidad, libros de misterio y color verde.' },
        { id: 'd2', name: 'Mateo', wishlist: 'Chocolates amargos, termo o accesorios de escritorio.' },
        { id: 'd3', name: 'Valentina', wishlist: 'Velas aromáticas de vainilla o plantas suculentas.' },
        { id: 'd4', name: 'Lucas', wishlist: 'Juegos de mesa pequeños o calcetines divertidos.' },
      ];
      const baseUrl = `${window.location.origin}${window.location.pathname}`;
      const { session } = await createEncryptedDraw(demoEvent, demoPeople, [], baseUrl);
      setDemoSession(session);
      window.location.hash = `#/s/${session.encodedDraw}`;
    } finally {
      setDemoLoading(false);
    }
  };

  const handleOpenMyEnvelope = (url: string) => {
    const hashIdx = url.indexOf('#');
    if (hashIdx !== -1) {
      window.location.hash = url.slice(hashIdx);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentRoute={route.view}
        hasSavedSession={Boolean(savedSession)}
        onNavigate={navigate}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6">
        {route.view === 'home' && (
          <LandingView
            onStartCreate={() => navigate('create')}
            onLaunchDemo={handleLaunchDemo}
            demoLoading={demoLoading}
          />
        )}

        {route.view === 'create' && (
          <CreateWizard
            onComplete={handleDrawComplete}
            onCancel={() => navigate('home')}
          />
        )}

        {route.view === 'panel' && savedSession && (
          <OrganizerDashboard
            session={savedSession}
            relaxedMutualPairs={relaxedMutualPairs}
            onUpdateSession={(updated) => persistSession(updated)}
            onOpenMyEnvelope={handleOpenMyEnvelope}
            onCreateNew={() => navigate('create')}
          />
        )}

        {route.view === 'panel' && !savedSession && (
          <div className="max-w-md mx-auto py-16 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#143D32]">
              No hay ningún sorteo guardado en este dispositivo
            </h2>
            <p className="text-sm text-[#5A645E]">
              Crea uno nuevo en segundos y comparte el enlace con tus amigos o familia.
            </p>
            <button
              type="button"
              onClick={() => navigate('create')}
              className="px-5 py-2.5 rounded-xl bg-[#143D32] text-white text-sm font-bold hover:bg-[#0F2F26] cursor-pointer"
            >
              Crear sorteo ahora
            </button>
          </div>
        )}

        {route.view === 'reveal' && (
          <RevealView
            key={`${route.encodedDraw || ''}-${route.participantIndex ?? ''}-${route.code ?? ''}`}
            encodedDraw={route.encodedDraw || ''}
            initialParticipantIndex={route.participantIndex}
            initialCode={route.code}
            demoSession={demoSession}
            onGoHome={() => navigate('home')}
          />
        )}
      </main>

      <footer className="border-t border-[#E7DEC8]/80 mt-12 py-6 px-4 text-center text-xs text-[#6B746E]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 font-semibold text-[#143D32]">
            <ShieldCheck className="w-4 h-4 text-[#C83E3B]" />
            <span>Sobre Secreto · 100% privado en tu navegador (Web Crypto AES-256-GCM)</span>
          </div>
          <div>Sin servidores · Sin esperas · Gratis para siempre</div>
        </div>
      </footer>
    </div>
  );
}

export default App;
