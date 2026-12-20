import React from 'react';
import { Gift, ShieldCheck, Sparkles, FolderKey } from 'lucide-react';

interface NavbarProps {
  currentRoute: 'home' | 'create' | 'panel' | 'reveal';
  hasSavedSession: boolean;
  onNavigate: (route: 'home' | 'create' | 'panel') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  hasSavedSession,
  onNavigate,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E7DEC8]/80 bg-[#FAF6F0]/85 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 group text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-[#143D32] text-[#FAF6F0] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform relative">
            <Gift className="w-5 h-5" />
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#C83E3B] border-2 border-[#FAF6F0]" />
          </div>
          <div>
            <div className="font-display font-bold text-lg leading-none text-[#143D32] tracking-tight">
              Sobre Secreto
            </div>
            <div className="text-[11px] text-[#66706A] font-medium mt-0.5 hidden sm:block">
              Intercambio de regalos sin trampas
            </div>
          </div>
        </button>

        <nav className="flex items-center gap-2">
          {hasSavedSession && currentRoute !== 'panel' && (
            <button
              type="button"
              onClick={() => onNavigate('panel')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#143D32] bg-[#E7EFEA] hover:bg-[#DAE7DF] transition-colors cursor-pointer"
            >
              <FolderKey className="w-4 h-4" />
              <span className="hidden sm:inline">Mi último sorteo</span>
              <span className="sm:hidden">Mi sorteo</span>
            </button>
          )}

          {currentRoute !== 'create' && (
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#143D32] text-[#FAF6F0] hover:bg-[#0F2F26] shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#F0C869]" />
              <span>Crear sorteo</span>
            </button>
          )}

          {currentRoute === 'reveal' && (
            <span
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E9F2EE] text-[#143D32] text-xs font-semibold"
              title="Cifrado AES-256-GCM en tu navegador"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Cifrado AES-256
            </span>
          )}
        </nav>
      </div>
    </header>
  );
};
