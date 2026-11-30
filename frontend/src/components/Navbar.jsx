import React from 'react';
import { ShieldCheck, Activity, User, LogOut, BookOpen, AlertTriangle, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ activeTab, setActiveTab, onOpenAuthModal }) {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-[#222222] bg-[#000000]/90 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand & Isotipo de escudo con check en lavanda */}
        <div 
          className="flex items-center gap-3 cursor-pointer select-none"
          onClick={() => setActiveTab('scanner')}
        >
          <div className="w-10 h-10 rounded-xl bg-[#111111] border border-[#222222] flex items-center justify-center text-[#D8B4FE] shadow-[0_0_15px_rgba(216,180,254,0.15)]">
            <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-[#F8F5FF] tracking-tight">SafeLink</span>
              <span className="text-xs px-2 py-0.5 rounded bg-[#A855F7]/20 text-[#D8B4FE] font-mono font-semibold border border-[#A855F7]/30">AI CR</span>
            </div>
            <p className="text-[11px] text-gray-400 -mt-0.5 font-light">"Antes de confiar, verifica"</p>
          </div>
        </div>

        {/* Navegación Principal */}
        <nav className="hidden md:flex items-center gap-1">
          <button
            onClick={() => setActiveTab('scanner')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'scanner' ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-[#F8F5FF]'
            }`}
          >
            Escáner Multicanal
          </button>
          <button
            onClick={() => setActiveTab('assistant')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'assistant' ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-[#F8F5FF]'
            }`}
          >
            SafeAssistant 24/7
          </button>
          <button
            onClick={() => setActiveTab('threats')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'threats' ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-[#F8F5FF]'
            }`}
          >
            ThreatIntel CR
          </button>
          <button
            onClick={() => setActiveTab('academy')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'academy' ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-[#F8F5FF]'
            }`}
          >
            Academia & Coach
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'reports' ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-[#F8F5FF]'
            }`}
          >
            Reportes Ciudadanos
          </button>
        </nav>

        {/* Estado del Sistema y Autenticación */}
        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#111111] border border-[#222222] text-[11px] font-mono">
            <span className="w-2 h-2 rounded-full bg-[#4EDEA3] animate-pulse"></span>
            <span className="text-[#4EDEA3] font-medium">• ACTIVO</span>
          </div>

          {user ? (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-[#F8F5FF] leading-tight">{user.fullName}</p>
                <p className="text-[10px] font-mono text-[#D8B4FE]">{user.role}</p>
              </div>
              <button 
                onClick={logout}
                title="Cerrar sesión"
                className="p-2 rounded-lg bg-[#111111] hover:bg-[#222222] border border-[#222222] text-gray-400 hover:text-[#FF9DAB] transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="px-4 py-1.5 rounded-lg bg-[#A855F7] hover:bg-[#9333EA] text-[#F8F5FF] text-xs font-semibold tracking-wide transition shadow-[0_0_12px_rgba(168,85,247,0.3)]"
            >
              Iniciar Sesión
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
