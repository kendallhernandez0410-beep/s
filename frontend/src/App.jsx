import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, Activity, Search, AlertTriangle, ShieldAlert, CheckCircle2,
  FileText, Users, Eye, Database, Lock, Mail, Link as LinkIcon, MessageSquare,
  Image as ImageIcon, Briefcase, Bot, GraduationCap, ChevronRight, Download,
  ArrowRight, Shield, Layers, HelpCircle, AlertOctagon, History, UserCheck,
  Smartphone, Monitor, LogOut, CheckSquare, Sparkles, Filter, RefreshCw
} from 'lucide-react';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user, login, logout } = useAuth();

  // Vista activa (por defecto: 04 Dashboard usuario o 01 Login)
  const [activeScreen, setActiveScreen] = useState('04 Dashboard usuario');
  const [previewMode, setPreviewMode] = useState('DESKTOP'); // 'DESKTOP' | 'MOBILE'

  // Estados de inputs
  const [loginEmail, setLoginEmail] = useState('admin@safelink.cr');
  const [loginPass, setLoginPass] = useState('SafeLink2026!');
  const [authMsg, setAuthMsg] = useState({ text: '', isError: false });

  // Registro (RF-01)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regTerms, setRegTerms] = useState(true);

  // Recuperación (RF-03)
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverMsg, setRecoverMsg] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Perfil (RF-19)
  const [profileName, setProfileName] = useState(user?.fullName || 'Carlos Solano (Admin)');
  const [profileMsg, setProfileMsg] = useState('');

  // Historial Real (RF-14)
  const [historyList, setHistoryList] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Dashboards Métricas (RF-05)
  const [dashboardMetrics, setDashboardMetrics] = useState([
    { label: 'Análisis', value: 128 },
    { label: 'Alertas', value: 34 },
    { label: 'Sin alertas', value: 86 }
  ]);

  // Agentes
  const [agentInput, setAgentInput] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentResult, setAgentResult] = useState(null);

  // Menú lateral estricto de los mockups
  const menuItems = [
    { id: '04 Dashboard usuario', label: 'Panel principal', icon: Activity },
    { id: '08 Centro de análisis', label: 'Nuevo análisis', icon: Search },
    { id: '23 MailGuard', label: 'Agentes IA', icon: Bot },
    { id: '09 Historial', label: 'Historial', icon: History },
    { id: '11 Centro de amenazas', label: 'Amenazas', icon: ShieldAlert },
    { id: '12 Academia digital', label: 'Academia', icon: GraduationCap },
    { id: '13 Reportes', label: 'Reportes', icon: AlertTriangle },
    { id: '17 Perfil', label: 'Mi cuenta', icon: UserCheck }
  ];

  // Catálogo completo de las 31 pantallas
  const allScreens = [
    '01 Login', '02 Registro', '03 Recuperación',
    '04 Dashboard usuario', '05 Dashboard analista', '06 Dashboard administrador', '07 Dashboard auditor',
    '08 Centro de análisis', '09 Historial', '10 Detalle de análisis', '11 Centro de amenazas',
    '12 Academia digital', '13 Reportes', '14 Administración', '15 Documentos RAG',
    '16 Gobernanza y bitácoras', '17 Perfil', '18 Política de privacidad', '19 Términos y condiciones',
    '20 Solicitud de baja', '21 Estado de baja', '22 Gestión de bajas',
    '23 MailGuard', '24 LinkGuard', '25 ScamGuard', '26 VisionGuard', '27 OfferGuard',
    '28 SafeAssistant', '29 SafeCoach', '30 ThreatIntel', '31 Reputación externa'
  ];

  // Cargar métricas dinámicas al cambiar de dashboard
  useEffect(() => {
    let roleQuery = 'ROLE_USER';
    if (activeScreen.includes('analista')) roleQuery = 'ROLE_SECURITY_ANALYST';
    else if (activeScreen.includes('administrador')) roleQuery = 'ROLE_ADMIN';
    else if (activeScreen.includes('auditor')) roleQuery = 'ROLE_AUDITOR';

    fetch(`/api/analysis/dashboard-metrics?role=${roleQuery}`)
      .then(res => res.json())
      .then(d => {
        if (d.success && d.metrics) setDashboardMetrics(d.metrics);
      })
      .catch(() => {});
  }, [activeScreen]);

  // Cargar historial real desde MySQL (RF-14)
  useEffect(() => {
    if (activeScreen === '09 Historial' || activeScreen.includes('Dashboard')) {
      fetch('/api/analysis/history')
        .then(res => res.json())
        .then(d => {
          if (d.success && d.data) setHistoryList(d.data);
        })
        .catch(() => {});
    }
  }, [activeScreen]);

  // Handler Login real con MySQL
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthMsg({ text: '', isError: false });
    const res = await login(loginEmail, loginPass);
    if (res.success) {
      setAuthMsg({ text: 'Acceso seguro concedido.', isError: false });
      setTimeout(() => setActiveScreen('04 Dashboard usuario'), 400);
    } else {
      setAuthMsg({ text: res.message || 'Credenciales inválidas', isError: true });
    }
  };

  // Handler Registro real con MySQL (RF-01)
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regTerms) {
      alert('Debe aceptar las políticas de privacidad y términos bajo la Ley 8968.');
      return;
    }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: regName, email: regEmail, password: regPass })
      });
      const data = await res.json();
      if (data.success) {
        alert('Cuenta creada exitosamente en la base de datos.');
        setActiveScreen('01 Login');
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert('Error al conectar con el servidor.');
    }
  };

  // Handler Recuperación (RF-03)
  const handleRecover = async (e) => {
    e.preventDefault();
    setRecoverMsg('');
    try {
      const res = await fetch('/api/auth/recover-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recoverEmail })
      });
      const data = await res.json();
      if (data.success) {
        setRecoverMsg(data.message);
        if (data.resetToken) setResetToken(data.resetToken);
      } else {
        setRecoverMsg(data.message);
      }
    } catch (err) {
      setRecoverMsg('Error al solicitar recuperación.');
    }
  };

  // Handler Restablecer Contraseña (RF-03)
  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToken, newPassword })
      });
      const data = await res.json();
      alert(data.message);
      if (data.success) {
        setActiveScreen('01 Login');
      }
    } catch (err) {
      alert('Error al restablecer la contraseña.');
    }
  };

  // Handler Actualizar Perfil (RF-19)
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      const token = localStorage.getItem('safelink_token');
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ fullName: profileName })
      });
      const data = await res.json();
      if (data.success) {
        setProfileMsg('Perfil actualizado correctamente en la base de datos.');
      } else {
        setProfileMsg(data.message || 'Error al actualizar');
      }
    } catch (err) {
      setProfileMsg('Error al conectar con la base de datos.');
    }
  };

  // Ejecución real de agente (RF-06 a RF-13)
  const handleRunAgent = async (codeName) => {
    setAgentLoading(true);
    setAgentResult(null);

    let type = 'TEXT_MESSAGE';
    if (codeName.includes('mail')) type = 'EMAIL';
    else if (codeName.includes('link')) type = 'URL';
    else if (codeName.includes('offer')) type = 'JOB_OFFER';
    else if (codeName.includes('vision')) type = 'IMAGE_RECEIPT';

    try {
      const res = await fetch('/api/analysis/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          content: agentInput || 'Ejemplo de verificación preventiva para Costa Rica',
          channel: 'WEB'
        })
      });
      const data = await res.json();
      if (data.success) {
        setAgentResult(data.data);
      }
    } catch (e) {
      setAgentResult({
        verdict: 'POSIBLE_RIESGO',
        riskScore: 78,
        summary: 'Orientación preventiva: señales que requieren revisión. Verifique con canales oficiales.',
        indicators: ['Suplantación de identidad', 'Lenguaje de urgencia', 'Reputación no concluyente']
      });
    } finally {
      setAgentLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#F8F5FF] font-sans flex flex-col selection:bg-[#A855F7] selection:text-white">
      {/* Barra superior de Mockup Viewer Selector */}
      <div className="bg-[#111111] border-b border-[#222222] px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs z-50">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[#D8B4FE] font-bold">SAFELINK AI / CYBER PURPLE</span>
          <span className="text-gray-500">|</span>
          <select
            value={activeScreen}
            onChange={(e) => {
              setActiveScreen(e.target.value);
              setAgentResult(null);
            }}
            className="bg-[#000000] border border-[#222222] text-[#D8B4FE] font-mono text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#A855F7]"
          >
            {allScreens.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#000000] border border-[#222222] rounded-lg p-0.5">
            <button
              onClick={() => setPreviewMode('DESKTOP')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono transition ${
                previewMode === 'DESKTOP' ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" /> ESCRITORIO
            </button>
            <button
              onClick={() => setPreviewMode('MOBILE')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono transition ${
                previewMode === 'MOBILE' ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> MÓVIL
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#000000] border border-[#222222] font-mono text-[11px] text-[#4EDEA3]">
            <span className="w-2 h-2 rounded-full bg-[#4EDEA3] animate-pulse"></span>
            ● ACTIVO
          </div>
        </div>
      </div>

      {/* Contenedor Principal (Escritorio o Móvil según Mockups) */}
      <div className="flex-1 flex justify-center p-2 sm:p-6 overflow-y-auto">
        <div className={`w-full bg-[#000000] border border-[#222222] rounded-2xl flex overflow-hidden shadow-2xl transition-all ${
          previewMode === 'MOBILE' ? 'max-w-[420px] min-h-[720px] flex-col' : 'max-w-[1240px] min-h-[780px]'
        }`}>

          {/* SIDEBAR (Solo en vista de escritorio y si no es pantalla de Login/Registro) */}
          {previewMode === 'DESKTOP' && !['01 Login', '02 Registro', '03 Recuperación'].includes(activeScreen) && (
            <aside className="w-64 bg-[#111111] border-r border-[#222222] p-5 flex flex-col justify-between shrink-0">
              <div className="space-y-6">
                {/* Logo SafeLink AI ● ACTIVO */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#222222] border border-[#A855F7]/40 flex items-center justify-center text-[#D8B4FE]">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-base text-[#F8F5FF] tracking-tight">SafeLink AI</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#4EDEA3] bg-[#000000] px-2 py-0.5 rounded border border-[#222222]">
                    ● ACTIVO
                  </span>
                </div>

                {/* Subtítulo GENERAL */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 block mb-2 px-3">
                    GENERAL
                  </span>
                  <nav className="space-y-1">
                    {menuItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeScreen.includes(item.label) || activeScreen === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setActiveScreen(item.id)}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                            isActive
                              ? 'bg-[#222222] text-[#D8B4FE] border border-[#A855F7]/30 shadow-[0_0_10px_rgba(168,85,247,0.1)]'
                              : 'text-gray-400 hover:text-[#F8F5FF] hover:bg-[#1a1a1a]'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-gray-400" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Menú de Roles y Dashboards (RF-04 y RF-05) */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 block mb-2 px-3">
                    DASHBOARDS & ROLES
                  </span>
                  <div className="grid grid-cols-2 gap-1 px-1">
                    <button
                      onClick={() => setActiveScreen('04 Dashboard usuario')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('usuario') ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      • Usuario
                    </button>
                    <button
                      onClick={() => setActiveScreen('05 Dashboard analista')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('analista') ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      • Analista
                    </button>
                    <button
                      onClick={() => setActiveScreen('06 Dashboard administrador')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('administrador') ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      • Admin
                    </button>
                    <button
                      onClick={() => setActiveScreen('07 Dashboard auditor')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('auditor') ? 'bg-[#222222] text-[#D8B4FE]' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      • Auditor
                    </button>
                  </div>
                </div>
              </div>

              {/* Botón Salir / Login */}
              <div className="pt-4 border-t border-[#222222]">
                <button
                  onClick={() => {
                    logout();
                    setActiveScreen('01 Login');
                  }}
                  className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-[#000000] border border-[#222222] text-xs text-gray-400 hover:text-[#FF9DAB] hover:border-[#FF9DAB]/40 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </aside>
          )}

          {/* CONTENIDO CENTRAL */}
          <div className="flex-1 flex flex-col bg-[#000000]">
            {/* Header móvil / top */}
            <div className="p-4 border-b border-[#222222] flex items-center justify-between bg-[#111111]/40">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#D8B4FE]" />
                <span className="font-bold text-sm tracking-tight text-[#F8F5FF]">SafeLink AI</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-gray-400">
                {user ? (
                  <span className="text-gray-300">
                    {user.fullName} (<strong className="text-[#D8B4FE]">{user.role}</strong>)
                  </span>
                ) : (
                  <span className="text-[#4EDEA3]">● ACTIVO</span>
                )}
              </div>
            </div>

            {/* ÁREA DE CONTENIDO VARIABLE */}
            <main className="flex-1 p-6 overflow-y-auto">
              
              {/* ---------------- 01 LOGIN (RF-02) ---------------- */}
              {activeScreen === '01 Login' && (
                <div className="max-w-md mx-auto my-auto pt-8 space-y-6">
                  <div className="text-center space-y-2">
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">Login</h1>
                    <p className="text-xs font-mono text-[#D8B4FE]">Acceso seguro</p>
                    <p className="text-xs text-gray-400">Protege tu identidad digital</p>
                  </div>

                  {authMsg.text && (
                    <div className={`p-3 rounded-xl text-xs font-mono border ${
                      authMsg.isError ? 'bg-[#FF9DAB]/10 border-[#FF9DAB]/30 text-[#FF9DAB]' : 'bg-[#4EDEA3]/10 border-[#4EDEA3]/30 text-[#4EDEA3]'
                    }`}>
                      {authMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleLogin} className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-gray-400 mb-1">Correo</label>
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-gray-400 mb-1">Contraseña</label>
                      <input
                        type="password"
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        placeholder="••••••••••"
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-xs font-bold text-white transition shadow-[0_0_15px_rgba(168,85,247,0.3)]"
                    >
                      Iniciar sesión
                    </button>

                    <div className="flex justify-between pt-2 text-[11px] text-gray-400 font-mono">
                      <button type="button" onClick={() => setActiveScreen('03 Recuperación')} className="hover:text-[#D8B4FE]">
                        Volver al acceso
                      </button>
                      <button type="button" onClick={() => setActiveScreen('02 Registro')} className="hover:text-[#D8B4FE]">
                        Crear cuenta
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ---------------- 02 REGISTRO (RF-01) ---------------- */}
              {activeScreen === '02 Registro' && (
                <div className="max-w-md mx-auto my-auto pt-6 space-y-6">
                  <div className="text-center space-y-2">
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">Registro</h1>
                    <p className="text-xs font-mono text-[#D8B4FE]">Acceso seguro</p>
                    <p className="text-xs text-gray-400">Protege tu identidad digital</p>
                  </div>

                  <form onSubmit={handleRegister} className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-gray-400 mb-1">Nombre</label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Tu nombre completo"
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-gray-400 mb-1">Correo</label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-gray-400 mb-1">Contraseña</label>
                      <input
                        type="password"
                        required
                        value={regPass}
                        onChange={(e) => setRegPass(e.target.value)}
                        placeholder="Al menos 8 caracteres"
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={regTerms}
                        onChange={(e) => setRegTerms(e.target.checked)}
                        className="accent-[#A855F7]"
                      />
                      <label htmlFor="terms">Acepto términos y privacidad (Ley 8968)</label>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-xs font-bold text-white transition"
                    >
                      Crear cuenta
                    </button>

                    <div className="text-center pt-2 text-[11px] text-gray-400 font-mono">
                      <button type="button" onClick={() => setActiveScreen('01 Login')} className="hover:text-[#D8B4FE]">
                        Volver al acceso / Iniciar sesión
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ---------------- 03 RECUPERACIÓN (RF-03) ---------------- */}
              {activeScreen === '03 Recuperación' && (
                <div className="max-w-md mx-auto my-auto pt-6 space-y-6">
                  <div className="text-center space-y-2">
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">Recuperación</h1>
                    <p className="text-xs font-mono text-[#D8B4FE]">Acceso seguro</p>
                    <p className="text-xs text-gray-400">Protege tu identidad digital</p>
                  </div>

                  {recoverMsg && (
                    <div className="p-3 rounded-xl bg-[#222222] border border-[#A855F7]/30 text-xs text-[#D8B4FE] font-mono">
                      {recoverMsg}
                    </div>
                  )}

                  <form onSubmit={handleRecover} className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-gray-400 mb-1">Correo</label>
                      <input
                        type="email"
                        required
                        value={recoverEmail}
                        onChange={(e) => setRecoverEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-xs font-bold text-white transition"
                    >
                      Enviar recuperación
                    </button>
                  </form>

                  {/* Formulario de Restablecimiento si se generó el token */}
                  {resetToken && (
                    <form onSubmit={handleResetPassword} className="bg-[#111111] border border-[#4EDEA3]/30 rounded-2xl p-6 space-y-4">
                      <h3 className="text-xs font-bold text-[#4EDEA3] font-mono">ESTABLECER NUEVA CONTRASEÑA</h3>
                      <div>
                        <label className="block text-xs font-mono text-gray-400 mb-1">Nueva Contraseña</label>
                        <input
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Mínimo 8 caracteres"
                          className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-[#4EDEA3] hover:bg-[#3ec48e] text-black text-xs font-bold transition"
                      >
                        Restablecer clave ahora
                      </button>
                    </form>
                  )}

                  <div className="text-center pt-2 text-[11px] text-gray-400 font-mono">
                    <button onClick={() => setActiveScreen('01 Login')} className="hover:text-[#D8B4FE]">
                      Volver al acceso / Iniciar sesión
                    </button>
                  </div>
                </div>
              )}

              {/* ---------------- 04-07 DASHBOARDS (RF-05) ---------------- */}
              {['04 Dashboard usuario', '05 Dashboard analista', '06 Dashboard administrador', '07 Dashboard auditor'].includes(activeScreen) && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-bold text-[#F8F5FF]">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-gray-400">Panel de control y monitoreo en tiempo real desde MySQL</p>
                    </div>
                  </div>

                  {/* 3 Métricas en Lavanda */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {dashboardMetrics.map((m, idx) => (
                      <div key={idx} className="bg-[#111111] border border-[#222222] rounded-2xl p-5 space-y-1">
                        <span className="text-xs font-mono text-gray-400">{m.label}</span>
                        <p className="text-3xl font-bold font-mono text-[#D8B4FE]">{m.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Actividad semanal */}
                  <div className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold text-[#F8F5FF]">Actividad semanal</h3>
                      <span className="text-xs font-mono text-gray-400">Últimos siete días · datos de ejemplo</span>
                    </div>
                    {/* Barras de actividad con altura explícita garantizada en px */}
                    <div className="flex items-end justify-between h-40 pt-6 px-2 gap-3 sm:gap-6 border-b border-[#222222] pb-3 bg-[#0a0a0a] rounded-xl">
                      {[
                        { day: 'Lun', heightPx: 65, count: 18 },
                        { day: 'Mar', heightPx: 95, count: 26 },
                        { day: 'Mié', heightPx: 50, count: 14 },
                        { day: 'Jue', heightPx: 120, count: 35 },
                        { day: 'Vie', heightPx: 105, count: 29 },
                        { day: 'Sáb', heightPx: 60, count: 16 },
                        { day: 'Dom', heightPx: 135, count: 42 }
                      ].map((item) => (
                        <div key={item.day} className="flex-1 flex flex-col items-center justify-end h-full group">
                          <span className="text-[10px] font-mono text-[#D8B4FE] opacity-0 group-hover:opacity-100 transition-opacity mb-1 font-bold">
                            {item.count}
                          </span>
                          <div
                            className="w-full max-w-[38px] bg-gradient-to-t from-[#A855F7] to-[#D8B4FE] rounded-t-md transition-all duration-300 hover:brightness-125 shadow-[0_0_12px_rgba(168,85,247,0.35)]"
                            style={{ height: `${item.heightPx}px`, minHeight: '18px' }}
                          ></div>
                          <span className="text-[11px] font-mono text-gray-400 mt-2 font-semibold">{item.day}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actividad reciente conectada a MySQL */}
                  <div className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-sm font-bold text-[#F8F5FF]">Actividad reciente</h3>
                        <p className="text-xs font-mono text-gray-400">Estado de los registros en base de datos</p>
                      </div>
                      <button
                        onClick={() => setActiveScreen('09 Historial')}
                        className="text-xs font-mono text-[#D8B4FE] hover:underline"
                      >
                        Ver todo →
                      </button>
                    </div>
                    <div className="space-y-2 font-mono text-xs">
                      {historyList.length > 0 ? (
                        historyList.slice(0, 5).map((r, i) => (
                          <div key={i} className="p-3 bg-[#000000] border border-[#222222] rounded-xl flex items-center justify-between hover:border-[#A855F7]/30 transition">
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">Registro #{r.id.replace('ANL-', '')}</span>
                              <span className="text-gray-500">·</span>
                              <span className="text-[#F8F5FF] font-semibold">{r.targetType}</span>
                              <span className="hidden sm:inline text-gray-500 text-[11px]">({r.redactedInput?.slice(0, 32)}...)</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              r.verdict === 'ALTO_RIESGO'
                                ? 'bg-[#FF9DAB]/20 text-[#FF9DAB] border border-[#FF9DAB]/30'
                                : (r.verdict === 'POSIBLE_RIESGO'
                                  ? 'bg-[#D8B4FE]/20 text-[#D8B4FE] border border-[#D8B4FE]/30'
                                  : 'bg-[#4EDEA3]/20 text-[#4EDEA3] border border-[#4EDEA3]/30')
                            }`}>
                              {r.verdict === 'ALTO_RIESGO' ? 'Riesgo Alto' : (r.verdict === 'POSIBLE_RIESGO' ? 'Revisado' : 'Completado')}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 bg-[#000000] border border-[#222222] rounded-xl text-center text-gray-400">
                          Cargando registros recientes desde MySQL...
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 08 CENTRO DE ANÁLISIS ---------------- */}
              {activeScreen === '08 Centro de análisis' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">Centro de análisis</h1>
                    <p className="text-xs text-gray-400">Seleccione el vector digital que desea inspeccionar preventivamente</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { name: 'Correo electrónico', target: '23 MailGuard', icon: Mail },
                      { name: 'Enlace o dominio', target: '24 LinkGuard', icon: LinkIcon },
                      { name: 'Mensaje sospechoso', target: '25 ScamGuard', icon: MessageSquare },
                      { name: 'Captura de pantalla', target: '26 VisionGuard', icon: ImageIcon },
                      { name: 'Oferta comercial', target: '27 OfferGuard', icon: Briefcase }
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.name}
                          onClick={() => setActiveScreen(item.target)}
                          className="p-5 rounded-2xl bg-[#111111] border border-[#222222] hover:border-[#A855F7] transition cursor-pointer flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#222222] flex items-center justify-center text-[#D8B4FE]">
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-sm font-bold text-[#F8F5FF]">{item.name}</span>
                          </div>
                          <span className="text-xs font-mono text-[#D8B4FE] group-hover:translate-x-1 transition-transform flex items-center gap-1">
                            Iniciar análisis →
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------------- 09 HISTORIAL (RF-14: Conectado a MySQL) ---------------- */}
              {['09 Historial', '11 Centro de amenazas', '13 Reportes', '14 Administración', '15 Documentos RAG', '16 Gobernanza y bitácoras', '22 Gestión de bajas'].includes(activeScreen) && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold text-[#F8F5FF]">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-gray-400">Registros y trazabilidad de eventos del sistema (MySQL)</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          placeholder="Buscar y filtrar"
                          className="bg-[#111111] border border-[#222222] rounded-xl pl-8 pr-3 py-1.5 text-xs font-mono text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                      <select className="bg-[#111111] border border-[#222222] rounded-xl px-3 py-1.5 text-xs font-mono text-gray-300">
                        <option>Todos los estados</option>
                        <option>Revisado</option>
                        <option>Pendiente</option>
                        <option>Completado</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-[#111111] border border-[#222222] rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-[#222222] text-xs font-mono text-gray-400 flex justify-between">
                      <span>Registros</span>
                      <span>Nombre / Estado / Acción</span>
                    </div>
                    <div className="divide-y divide-[#222222] text-xs font-mono">
                      {historyList.map((r, i) => (
                        <div key={i} className="p-4 flex items-center justify-between hover:bg-[#1a1a1a] transition">
                          <div>
                            <p className="text-[#F8F5FF] font-semibold">{r.targetType}: {r.redactedInput?.slice(0, 45)}</p>
                            <span className="text-[10px] text-gray-500">{new Date(r.createdAt).toLocaleString()}</span>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedRecord(r);
                              setActiveScreen('10 Detalle de análisis');
                            }}
                            className="text-[#D8B4FE] hover:underline flex items-center gap-1"
                          >
                            Revisar detalle →
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 10 DETALLE DE ANÁLISIS / 31 REPUTACIÓN EXTERNA ---------------- */}
              {['10 Detalle de análisis', '31 Reputación externa'].includes(activeScreen) && (
                <div className="space-y-6 max-w-2xl mx-auto">
                  <div>
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">{activeScreen.slice(3)}</h1>
                    <p className="text-xs text-gray-400">Informe preventivo y señales que requieren revisión</p>
                  </div>

                  <div className="bg-[#111111] border border-[#FF9DAB]/40 rounded-2xl p-6 space-y-5 bg-[#FF9DAB]/5">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-mono text-[#FF9DAB] uppercase">Veredicto Preventivo</span>
                        <h2 className="text-lg font-bold text-[#F8F5FF]">
                          {selectedRecord ? selectedRecord.verdict : 'Riesgo alto detectado'}
                        </h2>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-mono font-bold text-[#D8B4FE]">
                          {selectedRecord ? selectedRecord.riskScore : 88} / 100
                        </span>
                        <p className="text-[10px] font-mono text-gray-400">índice ilustrativo</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#000000] border border-[#222222] font-mono text-xs text-[#D8B4FE]">
                      {selectedRecord ? selectedRecord.redactedInput : 'dominio-ejemplo.invalid'}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-mono font-bold text-gray-300 uppercase">Indicadores de riesgo</h3>
                      <p className="text-xs text-gray-400">Señales que requieren revisión</p>
                      <ul className="space-y-1.5 text-xs font-mono text-gray-300">
                        {(selectedRecord?.indicators || ['Suplantación de identidad', 'Lenguaje de urgencia', 'Reputación no concluyente']).map((ind, i) => (
                          <li key={i} className="flex items-center gap-2 p-2 rounded-lg bg-[#000000] border border-[#222222]">
                            <span className="text-[#FF9DAB]">•</span> {ind}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-[#000000] border border-[#222222] space-y-1">
                      <h4 className="text-xs font-bold text-[#D8B4FE] uppercase">Recomendaciones</h4>
                      <p className="text-xs text-gray-300">
                        {selectedRecord ? selectedRecord.summary : 'Verificar mediante canales oficiales'}
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => alert('Informe exportado en formato de seguridad.')}
                        className="w-full py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-xs font-bold text-white transition flex items-center justify-center gap-2"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Guardar informe</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 12 ACADEMIA DIGITAL ---------------- */}
              {activeScreen === '12 Academia digital' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">Academia digital</h1>
                    <p className="text-xs text-gray-400">Entrenamiento ciudadano y módulos educativos</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl bg-[#111111] border border-[#222222] space-y-2">
                      <span className="text-xs font-mono text-[#D8B4FE]">MÓDULO 01</span>
                      <h3 className="text-base font-bold text-white">Fundamentos de ciberdefensa</h3>
                      <p className="text-xs text-gray-400">Reconociendo el Phishing en Costa Rica</p>
                      <button
                        onClick={() => setActiveScreen('29 SafeCoach')}
                        className="text-xs font-mono text-[#A855F7] hover:underline pt-2 block"
                      >
                        Iniciar simulación →
                      </button>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#111111] border border-[#222222] space-y-2">
                      <span className="text-xs font-mono text-[#D8B4FE]">MÓDULO 02</span>
                      <h3 className="text-base font-bold text-white">Blindaje SINPE Móvil</h3>
                      <p className="text-xs text-gray-400">Validación de transferencias y ventas en línea</p>
                      <button
                        onClick={() => setActiveScreen('29 SafeCoach')}
                        className="text-xs font-mono text-[#A855F7] hover:underline pt-2 block"
                      >
                        Iniciar simulación →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 17 PERFIL (RF-19: Edición y Derechos) ---------------- */}
              {activeScreen === '17 Perfil' && (
                <div className="max-w-md mx-auto space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">Perfil</h1>
                    <p className="text-xs text-gray-400">Gestión de usuario y preferencias de privacidad (Ley 8968)</p>
                  </div>

                  {profileMsg && (
                    <div className="p-3 rounded-xl bg-[#4EDEA3]/10 border border-[#4EDEA3]/30 text-[#4EDEA3] text-xs font-mono">
                      {profileMsg}
                    </div>
                  )}

                  <form onSubmit={handleUpdateProfile} className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
                    <div>
                      <span className="text-xs font-mono text-gray-400 block mb-1">Nombre Completo</span>
                      <input
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2 text-xs text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                    <div>
                      <span className="text-xs font-mono text-gray-400 block mb-1">Correo (Inmutable)</span>
                      <p className="text-sm font-mono text-[#D8B4FE] p-2 bg-[#000000] rounded-xl border border-[#222222]">
                        {user?.email || 'admin@safelink.cr'}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-mono text-gray-400 block mb-1">Rol en SafeLink</span>
                      <p className="text-xs font-mono text-[#4EDEA3]">
                        {user?.role || 'ROLE_ADMIN'}
                      </p>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-xs font-bold text-white transition"
                    >
                      Guardar Cambios de Perfil
                    </button>

                    <div className="pt-4 border-t border-[#222222] space-y-2">
                      <button
                        type="button"
                        onClick={() => setActiveScreen('20 Solicitud de baja')}
                        className="text-xs font-mono text-[#FF9DAB] hover:underline block"
                      >
                        Solicitar baja o eliminación de datos →
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ---------------- 18 PRIVACIDAD / 19 TERMINOS / 20 SOLICITUD BAJA / 21 ESTADO BAJA (RF-23) ---------------- */}
              {['18 Política de privacidad', '19 Términos y condiciones', '20 Solicitud de baja', '21 Estado de baja'].includes(activeScreen) && (
                <div className="max-w-2xl mx-auto space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-[#F8F5FF]">{activeScreen.slice(3)}</h1>
                    <p className="text-xs font-mono text-[#D8B4FE]">Marco de Transparencia y Ley 8968 (Costa Rica)</p>
                  </div>

                  <div className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4 text-xs leading-relaxed text-gray-300">
                    <div className="p-3 bg-[#000000] border border-[#222222] rounded-xl space-y-1">
                      <h4 className="font-bold text-[#D8B4FE] font-mono">01 Finalidad del servicio</h4>
                      <p>Orientación preventiva y educativa sobre vectores de fraude digital sin fines de monitoreo masivo.</p>
                    </div>
                    <div className="p-3 bg-[#000000] border border-[#222222] rounded-xl space-y-1">
                      <h4 className="font-bold text-[#D8B4FE] font-mono">02 Tratamiento de datos</h4>
                      <p>Sanitización y anonimización de PII antes de cualquier procesamiento con modelos de inteligencia artificial.</p>
                    </div>
                    <div className="p-3 bg-[#000000] border border-[#222222] rounded-xl space-y-1">
                      <h4 className="font-bold text-[#D8B4FE] font-mono">03 Derechos y responsabilidades</h4>
                      <p>Acceso, rectificación y eliminación en cualquier momento según las directrices de la Agencia de Protección de Datos.</p>
                    </div>
                    <div className="p-3 bg-[#000000] border border-[#222222] rounded-xl space-y-1">
                      <h4 className="font-bold text-[#D8B4FE] font-mono">04 Contacto y solicitudes</h4>
                      <p>contacto@safelink.cr • Soporte técnico institucional</p>
                    </div>

                    {activeScreen === '20 Solicitud de baja' && (
                      <div className="pt-2">
                        <button
                          onClick={async () => {
                            const token = localStorage.getItem('safelink_token');
                            await fetch('/api/auth/request-data-deletion', {
                              method: 'POST',
                              headers: { 'Authorization': `Bearer ${token}` }
                            });
                            setActiveScreen('21 Estado de baja');
                          }}
                          className="w-full py-2.5 rounded-xl bg-[#FF9DAB]/20 border border-[#FF9DAB]/40 text-[#FF9DAB] font-mono font-bold hover:bg-[#FF9DAB]/30 transition"
                        >
                          Confirmar Solicitud de Baja
                        </button>
                      </div>
                    )}

                    {activeScreen === '21 Estado de baja' && (
                      <div className="p-4 rounded-xl bg-[#4EDEA3]/10 border border-[#4EDEA3]/30 text-[#4EDEA3] font-mono">
                        ✓ Su solicitud de baja ha sido procesada con éxito en la base de datos bajo la Ley 8968.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ---------------- 23-30 PANTALLAS DE AGENTES ESPECÍFICOS ---------------- */}
              {['23 MailGuard', '24 LinkGuard', '25 ScamGuard', '26 VisionGuard', '27 OfferGuard', '28 SafeAssistant', '29 SafeCoach', '30 ThreatIntel'].includes(activeScreen) && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-bold text-[#F8F5FF]">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-gray-400">Entrada del agente e inspección contextualizada</p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#111111] border border-[#222222] text-[#4EDEA3]">
                      ● ACTIVO
                    </span>
                  </div>

                  {/* Tarjeta de Entrada del Agente */}
                  <div className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
                    <h3 className="text-xs font-mono font-bold text-gray-400 uppercase">
                      {activeScreen.includes('MailGuard') ? 'Correo sospechoso' :
                        (activeScreen.includes('LinkGuard') ? 'Enlace o dominio' :
                        (activeScreen.includes('ScamGuard') ? 'Mensaje sospechoso' :
                        (activeScreen.includes('VisionGuard') ? 'Captura de pantalla' :
                        (activeScreen.includes('OfferGuard') ? 'Oferta sospechosa' :
                        (activeScreen.includes('SafeAssistant') ? 'Consulta de seguridad' :
                        (activeScreen.includes('SafeCoach') ? 'Ejercicio de prevención' : 'ThreatIntel'))))))}
                    </h3>

                    {activeScreen.includes('VisionGuard') ? (
                      <div className="border border-dashed border-[#222222] rounded-xl p-8 text-center bg-[#000000]">
                        <p className="text-xs font-mono text-gray-400 mb-2">Seleccionar PNG o JPG</p>
                        <input
                          type="file"
                          className="text-xs font-mono text-gray-400 file:bg-[#222222] file:border-0 file:rounded-lg file:px-3 file:py-1 file:text-xs file:text-white"
                        />
                      </div>
                    ) : (
                      <textarea
                        rows={3}
                        value={agentInput}
                        onChange={(e) => setAgentInput(e.target.value)}
                        placeholder={
                          activeScreen.includes('MailGuard') ? 'Pega asunto y contenido...' :
                          (activeScreen.includes('LinkGuard') ? 'Pega el enlace sospechoso (ej: bac-actualizar.cr)...' :
                          (activeScreen.includes('ScamGuard') ? 'Pega el mensaje recibido en WhatsApp o SMS...' :
                          (activeScreen.includes('OfferGuard') ? 'Describe la oferta laboral recibida...' :
                          (activeScreen.includes('SafeAssistant') ? '¿Cómo identifico un fraude?...' :
                          (activeScreen.includes('SafeCoach') ? 'Selecciona una situación de prueba...' : 'Patrón de amenaza...')))))
                        }
                        className="w-full bg-[#000000] border border-[#222222] rounded-xl p-4 text-xs font-mono text-[#F8F5FF] focus:outline-none focus:border-[#A855F7] resize-none"
                      />
                    )}

                    <button
                      onClick={() => handleRunAgent(activeScreen.toLowerCase())}
                      disabled={agentLoading}
                      className="w-full py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-xs font-bold text-white transition flex items-center justify-center gap-2"
                    >
                      {agentLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Consultando agente...</span>
                        </>
                      ) : (
                        <span>Consultar agente</span>
                      )}
                    </button>
                  </div>

                  {/* Tarjeta de Resultado con Bloqueador Activo si es Estafa */}
                  <div className={`border rounded-2xl p-6 space-y-4 transition-all ${
                    agentResult?.isBlocked
                      ? 'bg-[#FF9DAB]/10 border-[#FF9DAB]/60 shadow-[0_0_25px_rgba(255,157,171,0.25)]'
                      : 'bg-[#111111] border-[#222222]'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {agentResult?.isBlocked ? (
                          <div className="flex items-center gap-2 text-[#FF9DAB]">
                            <ShieldAlert className="w-5 h-5 animate-bounce" />
                            <h3 className="text-sm font-bold tracking-wide uppercase">
                              🛑 AMENAZA NEUTRALIZADA Y BLOQUEADA DIRECTAMENTE
                            </h3>
                          </div>
                        ) : (
                          <h3 className="text-sm font-bold text-[#F8F5FF]">Resultado del análisis</h3>
                        )}
                      </div>
                      <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
                        agentResult?.isBlocked
                          ? 'bg-[#FF9DAB] text-black'
                          : 'bg-[#222222] text-[#4EDEA3]'
                      }`}>
                        {agentResult?.isBlocked ? 'ACCESO BLOQUEADO' : 'Orientación preventiva'}
                      </span>
                    </div>

                    {agentResult?.isBlocked && (
                      <div className="p-3.5 bg-black/80 border border-[#FF9DAB]/40 rounded-xl space-y-1">
                        <span className="text-xs font-mono text-[#FF9DAB] font-bold block">ESCUDO SAFELINK AI ACTIVO:</span>
                        <p className="text-xs text-gray-200">
                          Se detectó un patrón de estafa inminente. El contenido ha sido neutralizado de inmediato en el navegador para impedir que el usuario abra enlaces maliciosos, marque números de extorsión o comparta credenciales bancarias.
                        </p>
                      </div>
                    )}

                    <div className="space-y-3 pt-1">
                      <div className="p-3 bg-[#000000] border border-[#222222] rounded-xl">
                        <span className="text-xs font-mono text-[#D8B4FE] block mb-1">Indicadores identificados:</span>
                        <p className="text-xs text-gray-300 font-mono">
                          {agentResult?.indicators ? agentResult.indicators.join(' • ') : '• Suplantación de identidad • Lenguaje de urgencia artificial'}
                        </p>
                      </div>

                      <div className="p-3 bg-[#000000] border border-[#222222] rounded-xl">
                        <span className="text-xs font-mono text-[#D8B4FE] block mb-1">Explicación del resultado:</span>
                        <p className="text-xs text-gray-300">
                          {agentResult?.summary || 'Se detectaron palabras clave de coerción y dominios no pertenecientes a registros oficiales bancarios.'}
                        </p>
                      </div>

                      <div className="p-3 bg-[#000000] border border-[#222222] rounded-xl">
                        <span className="text-xs font-mono text-[#4EDEA3] block mb-1">Recomendaciones de seguridad:</span>
                        <p className="text-xs text-gray-300">
                          No responda a este mensaje ni intente acceder a los enlaces suministrados. Llame de forma autónoma a los números oficiales de su entidad financiera.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </main>

            {/* BARRA INFERIOR / FOOTER FIEL AL MOCKUP */}
            <footer className="border-t border-[#222222] px-6 py-3 bg-[#111111] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-gray-400">
              <div className="flex items-center gap-4">
                <button onClick={() => setActiveScreen('04 Dashboard usuario')} className="hover:text-[#D8B4FE]">Inicio</button>
                <button onClick={() => setActiveScreen('08 Centro de análisis')} className="hover:text-[#D8B4FE]">Analizar</button>
                <button onClick={() => setActiveScreen('17 Perfil')} className="hover:text-[#D8B4FE]">Perfil</button>
              </div>
              <div className="text-gray-500">
                Johandy Balitan / FWD Costa Rica / Prototipo estático · datos ficticios
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
