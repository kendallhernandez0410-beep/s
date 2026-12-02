import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, Activity, Search, AlertTriangle, ShieldAlert, CheckCircle2,
  FileText, Users, Eye, Database, Lock, Mail, Link as LinkIcon, MessageSquare,
  Image as ImageIcon, Briefcase, Bot, GraduationCap, ChevronRight, Download,
  ArrowRight, Shield, Layers, HelpCircle, AlertOctagon, History, UserCheck,
  Smartphone, Monitor, LogOut, CheckSquare, Sparkles, Filter, RefreshCw,
  Sun, Moon, Menu, X, Building2, DollarSign
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';

export default function App() {
  const { user, login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  // Vista activa (por defecto: 04 Dashboard usuario o 01 Login)
  const [activeScreen, setActiveScreen] = useState('04 Dashboard usuario');
  const [previewMode, setPreviewMode] = useState('RESPONSIVE'); // 'RESPONSIVE' | 'DESKTOP' | 'MOBILE'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  // Agentes (OpenRouter Texto + Visión Base64/URL)
  const [agentInput, setAgentInput] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptImageUrl, setReceiptImageUrl] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentResult, setAgentResult] = useState(null);

  // Agente 6: SafeAssistant Chat interactivo
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'bot',
      text: 'Hola, soy SafeAssistant. Puedo orientarte 24/7 sobre estafas en SINPE Móvil, SMS falsos del Ministerio de Hacienda, suplantación bancaria o llamadas carcelarias en Costa Rica. ¿Qué deseas verificar hoy?',
      tips: ['Nunca compartas códigos token u OTP', 'Verifica siempre en tu aplicación bancaria oficial']
    }
  ]);

  // Agente 7: SafeCoach Educativo
  const [coachCategory, setCoachCategory] = useState('SINPE_MOVIL');
  const [coachScenario, setCoachScenario] = useState(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachSelectedOption, setCoachSelectedOption] = useState(null);

  // Agente 8: ThreatIntel CR
  const [threatOverview, setThreatOverview] = useState(null);
  const [threatLoading, setThreatLoading] = useState(false);

  // APIs Externas Oficiales de Costa Rica (Hacienda & BCCR)
  const [haciendaCedula, setHaciendaCedula] = useState('3101012019');
  const [haciendaResult, setHaciendaResult] = useState(null);
  const [haciendaLoading, setHaciendaLoading] = useState(false);
  const [bccrData, setBccrData] = useState(null);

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

    // Consulta automática de API BCCR al entrar a Reputación Externa
    if (activeScreen === '31 Reputación externa' && !bccrData) {
      fetch('/api/external/bccr-exchange-rate')
        .then(res => res.json())
        .then(data => setBccrData(data))
        .catch(() => {});
    }

    // Cargar SafeCoach al abrir la pantalla 29
    if (activeScreen === '29 SafeCoach' && !coachScenario) {
      loadCoachScenario(coachCategory);
    }

    // Cargar ThreatIntel CR al abrir la pantalla 30
    if (activeScreen === '30 ThreatIntel' && !threatOverview) {
      loadThreatIntel();
    }
  }, [activeScreen]);

  const loadCoachScenario = async (category) => {
    setCoachCategory(category);
    setCoachSelectedOption(null);
    setCoachLoading(true);
    try {
      const res = await fetch(`/api/agents/coach/simulation?category=${category}`);
      const d = await res.json();
      if (d.success && d.data) setCoachScenario(d.data);
    } catch {
      // mantiene estado previo si hay fallo de red
    } finally {
      setCoachLoading(false);
    }
  };

  const loadThreatIntel = async () => {
    setThreatLoading(true);
    try {
      const res = await fetch('/api/agents/threat-intel/overview');
      const d = await res.json();
      if (d.success && d.data) setThreatOverview(d.data);
    } catch {
      // mantiene estado previo
    } finally {
      setThreatLoading(false);
    }
  };

  const handleSendChat = async (e) => {
    if (e) e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;

    const updatedHistory = [...chatMessages, { sender: 'user', text: trimmed }];
    setChatMessages(updatedHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, conversationHistory: updatedHistory })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setChatMessages(prev => [
          ...prev,
          {
            sender: 'bot',
            text: data.data.reply,
            tips: data.data.guidanceTips || [],
            provider: data.data.provider
          }
        ]);
      }
    } catch {
      setChatMessages(prev => [
        ...prev,
        { sender: 'bot', text: 'No se pudo conectar con SafeAssistant en este momento.', tips: [] }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Consulta en tiempo real de Ministerio de Hacienda
  const handleQueryHacienda = async (e) => {
    if (e) e.preventDefault();
    setHaciendaLoading(true);
    setHaciendaResult(null);
    try {
      const res = await fetch(`/api/external/hacienda/${haciendaCedula}`);
      const data = await res.json();
      setHaciendaResult(data);
    } catch {
      setHaciendaResult({ success: false, message: 'No se pudo conectar con el servicio del Ministerio de Hacienda.' });
    } finally {
      setHaciendaLoading(false);
    }
  };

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

  // Ejecución real de los agentes escáner (MailGuard, LinkGuard, ScamGuard, VisionGuard, OfferGuard)
  const handleRunAgent = async (codeName) => {
    setAgentLoading(true);
    setAgentResult(null);
    const token = localStorage.getItem('safelink_token');

    try {
      if (codeName.includes('vision')) {
        const formData = new FormData();
        if (receiptFile) {
          formData.append('receipt', receiptFile);
        }
        if (receiptImageUrl.trim()) {
          formData.append('imageUrl', receiptImageUrl.trim());
        }
        if (agentInput.trim()) {
          formData.append('simulatedText', agentInput.trim());
        }

        const res = await fetch('/api/analysis/scan-receipt', {
          method: 'POST',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
          body: formData
        });
        const data = await res.json();
        if (data.success) {
          setAgentResult(data.data);
        }
      } else {
        let type = 'TEXT_MESSAGE';
        if (codeName.includes('mail')) type = 'EMAIL';
        else if (codeName.includes('link')) type = 'URL';
        else if (codeName.includes('offer')) type = 'JOB_OFFER';

        const res = await fetch('/api/analysis/scan', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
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

  // Determinación de clases de contenedor según el modo seleccionado
  const containerClasses = () => {
    if (previewMode === 'MOBILE') {
      return 'max-w-[420px] min-h-[720px] flex-col border border-border-card rounded-3xl shadow-2xl';
    }
    if (previewMode === 'DESKTOP') {
      return 'max-w-[1240px] min-h-[780px] border border-border-card rounded-2xl shadow-2xl';
    }
    // RESPONSIVE: se adapta al 100% en teléfonos, tablets y monitores
    return 'w-full max-w-7xl min-h-[85vh] border border-border-card rounded-2xl shadow-xl flex-col md:flex-row';
  };

  return (
    <div className="min-h-screen bg-bg-main text-text-main font-sans flex flex-col transition-colors duration-300">
      
      {/* Barra superior de Utilidades: Selector de Pantallas + Modo Claro/Oscuro + Selector Dispositivo */}
      <header className="bg-bg-card border-b border-border-card px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sticky top-0 z-50">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span className="font-mono text-lavender font-bold tracking-tight">SAFELINK AI</span>
          </div>
          <span className="text-gray-400 hidden sm:inline">|</span>
          <select
            value={activeScreen}
            onChange={(e) => {
              setActiveScreen(e.target.value);
              setAgentResult(null);
            }}
            className="bg-bg-main border border-border-card text-lavender font-mono text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-primary max-w-[220px] sm:max-w-none"
          >
            {allScreens.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Botón de Alternancia Modo Claro / Modo Oscuro */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-bg-elevated border border-border-card text-text-main hover:border-primary transition font-mono text-xs"
            title="Alternar Modo Claro / Modo Oscuro"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-yellow-400" />
                <span className="hidden sm:inline">Modo Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-purple-600" />
                <span className="hidden sm:inline">Modo Oscuro</span>
              </>
            )}
          </button>

          {/* Selector de Simulación de Dispositivo */}
          <div className="flex items-center bg-bg-main border border-border-card rounded-lg p-0.5">
            <button
              onClick={() => setPreviewMode('RESPONSIVE')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition ${
                previewMode === 'RESPONSIVE' ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
              }`}
              title="Adaptable a cualquier dispositivo"
            >
              Auto
            </button>
            <button
              onClick={() => setPreviewMode('DESKTOP')}
              className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono transition ${
                previewMode === 'DESKTOP' ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Monitor className="w-3 h-3" /> PC
            </button>
            <button
              onClick={() => setPreviewMode('MOBILE')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono transition ${
                previewMode === 'MOBILE' ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Smartphone className="w-3 h-3" /> Móvil
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-bg-main border border-border-card font-mono text-[11px] text-safe">
            <span className="w-2 h-2 rounded-full bg-safe animate-pulse"></span>
            ● ACTIVO
          </div>
        </div>
      </header>

      {/* Contenedor Adaptable y Responsivo */}
      <div className="flex-1 flex justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
        <div className={`w-full bg-bg-main flex overflow-hidden transition-all ${containerClasses()}`}>

          {/* SIDEBAR (Desktop y Tablet) */}
          {(previewMode === 'DESKTOP' || previewMode === 'RESPONSIVE') && !['01 Login', '02 Registro', '03 Recuperación'].includes(activeScreen) && (
            <aside className={`w-64 bg-bg-card border-r border-border-card p-5 flex-col justify-between shrink-0 transition-colors ${
              previewMode === 'RESPONSIVE' ? 'hidden md:flex' : 'flex'
            }`}>
              <div className="space-y-6">
                {/* Logo SafeLink AI ● ACTIVO */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-bg-elevated border border-primary/30 flex items-center justify-center text-lavender">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-base text-text-main tracking-tight">SafeLink AI</span>
                  </div>
                  <span className="text-[10px] font-mono text-safe bg-bg-main px-2 py-0.5 rounded border border-border-card">
                    ● ACTIVO
                  </span>
                </div>

                {/* Subtítulo GENERAL */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted block mb-2 px-3">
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
                              ? 'bg-bg-elevated text-lavender border border-primary/30 shadow-[0_0_10px_rgba(168,85,247,0.1)] font-semibold'
                              : 'text-text-muted hover:text-text-main hover:bg-bg-elevated'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-text-muted" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Menú de Roles y Dashboards */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted block mb-2 px-3">
                    DASHBOARDS & ROLES
                  </span>
                  <div className="grid grid-cols-2 gap-1 px-1">
                    <button
                      onClick={() => setActiveScreen('04 Dashboard usuario')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('usuario') ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
                      }`}
                    >
                      • Usuario
                    </button>
                    <button
                      onClick={() => setActiveScreen('05 Dashboard analista')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('analista') ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
                      }`}
                    >
                      • Analista
                    </button>
                    <button
                      onClick={() => setActiveScreen('06 Dashboard administrador')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('administrador') ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
                      }`}
                    >
                      • Admin
                    </button>
                    <button
                      onClick={() => setActiveScreen('07 Dashboard auditor')}
                      className={`p-2 rounded-lg text-[11px] font-mono text-left transition ${
                        activeScreen.includes('auditor') ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
                      }`}
                    >
                      • Auditor
                    </button>
                  </div>
                </div>
              </div>

              {/* Botón Salir / Login */}
              <div className="pt-4 border-t border-border-card">
                <button
                  onClick={() => {
                    logout();
                    setActiveScreen('01 Login');
                  }}
                  className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-bg-main border border-border-card text-xs text-text-muted hover:text-alert hover:border-alert/40 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </aside>
          )}

          {/* MENU DRAWER MÓVIL (Para dispositivos móviles en modo responsive) */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden flex">
              <div className="w-72 bg-bg-card border-r border-border-card p-5 flex flex-col justify-between h-full shadow-2xl animate-in slide-in-from-left duration-200">
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-border-card">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-6 h-6 text-lavender" />
                      <span className="font-bold text-base text-text-main">SafeLink AI</span>
                    </div>
                    <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded-lg text-text-muted">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <nav className="space-y-1">
                    {menuItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveScreen(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium ${
                          activeScreen === item.id ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted'
                        }`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </nav>
                </div>

                <button
                  onClick={() => {
                    logout();
                    setActiveScreen('01 Login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-bg-main border border-border-card text-xs text-alert"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}

          {/* CONTENIDO CENTRAL */}
          <div className="flex-1 flex flex-col bg-bg-main overflow-hidden">
            {/* Header de Vista */}
            <div className="p-4 border-b border-border-card flex items-center justify-between bg-bg-card/60">
              <div className="flex items-center gap-2">
                {/* Botón Hamburguesa en Móvil */}
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="p-1.5 rounded-lg border border-border-card bg-bg-elevated text-text-main md:hidden"
                  title="Abrir Menú"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <ShieldCheck className="w-5 h-5 text-lavender hidden sm:inline" />
                <span className="font-bold text-sm tracking-tight text-text-main">SafeLink AI</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-text-muted">
                {user ? (
                  <span className="text-text-muted truncate max-w-[180px] sm:max-w-none">
                    {user.fullName} (<strong className="text-lavender">{user.role}</strong>)
                  </span>
                ) : (
                  <span className="text-safe">● ACTIVO</span>
                )}
              </div>
            </div>

            {/* ÁREA DE CONTENIDO VARIABLE */}
            <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
              
              {/* ---------------- 01 LOGIN (RF-02) ---------------- */}
              {activeScreen === '01 Login' && (
                <div className="max-w-md mx-auto my-auto pt-4 sm:pt-8 space-y-6">
                  <div className="text-center space-y-2">
                    <h1 className="text-2xl sm:text-3xl font-bold text-text-main">Login</h1>
                    <p className="text-xs font-mono text-lavender">Acceso seguro</p>
                    <p className="text-xs text-text-muted">Protege tu identidad digital</p>
                  </div>

                  {authMsg.text && (
                    <div className={`p-3 rounded-xl text-xs font-mono border ${
                      authMsg.isError ? 'bg-alert/10 border-alert/30 text-alert' : 'bg-safe/10 border-safe/30 text-safe'
                    }`}>
                      {authMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleLogin} className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4 shadow-lg">
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Correo</label>
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Contraseña</label>
                      <input
                        type="password"
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        placeholder="••••••••••"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary transition"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition shadow-md"
                    >
                      Iniciar sesión
                    </button>

                    <div className="flex justify-between pt-2 text-[11px] text-text-muted font-mono">
                      <button type="button" onClick={() => setActiveScreen('03 Recuperación')} className="hover:text-lavender">
                        Volver al acceso
                      </button>
                      <button type="button" onClick={() => setActiveScreen('02 Registro')} className="hover:text-lavender">
                        Crear cuenta
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ---------------- 02 REGISTRO (RF-01) ---------------- */}
              {activeScreen === '02 Registro' && (
                <div className="max-w-md mx-auto my-auto pt-4 sm:pt-6 space-y-6">
                  <div className="text-center space-y-2">
                    <h1 className="text-2xl sm:text-3xl font-bold text-text-main">Registro</h1>
                    <p className="text-xs font-mono text-lavender">Acceso seguro</p>
                    <p className="text-xs text-text-muted">Protege tu identidad digital</p>
                  </div>

                  <form onSubmit={handleRegister} className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4 shadow-lg">
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Nombre</label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Tu nombre completo"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Correo</label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Contraseña</label>
                      <input
                        type="password"
                        required
                        value={regPass}
                        onChange={(e) => setRegPass(e.target.value)}
                        placeholder="Al menos 8 caracteres"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="flex items-center gap-2 text-xs text-text-muted">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={regTerms}
                        onChange={(e) => setRegTerms(e.target.checked)}
                        className="accent-primary"
                      />
                      <label htmlFor="terms">Acepto términos y privacidad (Ley 8968)</label>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                    >
                      Crear cuenta
                    </button>

                    <div className="text-center pt-2 text-[11px] text-text-muted font-mono">
                      <button type="button" onClick={() => setActiveScreen('01 Login')} className="hover:text-lavender">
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
                    <h1 className="text-2xl font-bold text-text-main">Recuperación</h1>
                    <p className="text-xs font-mono text-lavender">Acceso seguro</p>
                    <p className="text-xs text-text-muted">Protege tu identidad digital</p>
                  </div>

                  {recoverMsg && (
                    <div className="p-3 rounded-xl bg-bg-elevated border border-primary/30 text-xs text-lavender font-mono">
                      {recoverMsg}
                    </div>
                  )}

                  <form onSubmit={handleRecover} className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Correo</label>
                      <input
                        type="email"
                        required
                        value={recoverEmail}
                        onChange={(e) => setRecoverEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                    >
                      Enviar recuperación
                    </button>
                  </form>

                  {/* Formulario de Restablecimiento si se generó el token */}
                  {resetToken && (
                    <form onSubmit={handleResetPassword} className="bg-bg-card border border-safe/30 rounded-2xl p-6 space-y-4">
                      <h3 className="text-xs font-bold text-safe font-mono">ESTABLECER NUEVA CONTRASEÑA</h3>
                      <div>
                        <label className="block text-xs font-mono text-text-muted mb-1">Nueva Contraseña</label>
                        <input
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Mínimo 8 caracteres"
                          className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-safe text-white text-xs font-bold transition"
                      >
                        Restablecer clave ahora
                      </button>
                    </form>
                  )}

                  <div className="text-center pt-2 text-[11px] text-text-muted font-mono">
                    <button onClick={() => setActiveScreen('01 Login')} className="hover:text-lavender">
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
                      <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-text-muted">Panel de control y monitoreo en tiempo real desde MySQL</p>
                    </div>
                  </div>

                  {/* 3 Métricas en Lavanda */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {dashboardMetrics.map((m, idx) => (
                      <div key={idx} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-1 shadow-sm">
                        <span className="text-xs font-mono text-text-muted">{m.label}</span>
                        <p className="text-3xl font-bold font-mono text-lavender">{m.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Actividad semanal */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold text-text-main">Actividad semanal</h3>
                      <span className="text-xs font-mono text-text-muted">Últimos siete días · datos de ejemplo</span>
                    </div>
                    {/* Barras de actividad con altura garantizada y responsiva */}
                    <div className="flex items-end justify-between h-40 pt-6 px-2 gap-2 sm:gap-6 border-b border-border-card pb-3 bg-bg-elevated rounded-xl">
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
                          <span className="text-[10px] font-mono text-lavender opacity-0 group-hover:opacity-100 transition-opacity mb-1 font-bold">
                            {item.count}
                          </span>
                          <div
                            className="w-full max-w-[38px] bg-gradient-to-t from-primary to-lavender rounded-t-md transition-all duration-300 hover:brightness-125 shadow-md"
                            style={{ height: `${item.heightPx}px`, minHeight: '18px' }}
                          ></div>
                          <span className="text-[11px] font-mono text-text-muted mt-2 font-semibold">{item.day}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actividad reciente conectada a MySQL */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-sm font-bold text-text-main">Actividad reciente</h3>
                        <p className="text-xs font-mono text-text-muted">Estado de los registros en base de datos</p>
                      </div>
                      <button
                        onClick={() => setActiveScreen('09 Historial')}
                        className="text-xs font-mono text-lavender hover:underline"
                      >
                        Ver todo →
                      </button>
                    </div>
                    <div className="space-y-2 font-mono text-xs">
                      {historyList.length > 0 ? (
                        historyList.slice(0, 5).map((r, i) => (
                          <div key={i} className="p-3 bg-bg-input border border-border-card rounded-xl flex items-center justify-between hover:border-primary/40 transition">
                            <div className="flex items-center gap-2 truncate pr-2">
                              <span className="text-text-muted shrink-0">#{r.id.replace('ANL-', '')}</span>
                              <span className="text-text-muted">·</span>
                              <span className="text-text-main font-semibold shrink-0">{r.targetType}</span>
                              <span className="hidden sm:inline text-text-muted text-[11px] truncate">({r.redactedInput})</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              r.verdict === 'ALTO_RIESGO'
                                ? 'bg-alert/20 text-alert border border-alert/30'
                                : (r.verdict === 'POSIBLE_RIESGO'
                                  ? 'bg-lavender/20 text-lavender border border-lavender/30'
                                  : 'bg-safe/20 text-safe border border-safe/30')
                            }`}>
                              {r.verdict === 'ALTO_RIESGO' ? 'Riesgo Alto' : (r.verdict === 'POSIBLE_RIESGO' ? 'Revisado' : 'Completado')}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 bg-bg-input border border-border-card rounded-xl text-center text-text-muted">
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
                    <h1 className="text-2xl font-bold text-text-main">Centro de análisis</h1>
                    <p className="text-xs text-text-muted">Seleccione el vector digital que desea inspeccionar preventivamente</p>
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
                          className="p-5 rounded-2xl bg-bg-card border border-border-card hover:border-primary transition cursor-pointer flex items-center justify-between group shadow-sm"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-bg-elevated flex items-center justify-center text-lavender">
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-sm font-bold text-text-main">{item.name}</span>
                          </div>
                          <span className="text-xs font-mono text-lavender group-hover:translate-x-1 transition-transform flex items-center gap-1 font-semibold">
                            Iniciar análisis →
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------------- 09 HISTORIAL (RF-14) ---------------- */}
              {['09 Historial', '11 Centro de amenazas', '13 Reportes', '14 Administración', '15 Documentos RAG', '16 Gobernanza y bitácoras', '22 Gestión de bajas'].includes(activeScreen) && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-text-muted">Registros y trazabilidad de eventos del sistema (MySQL)</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 sm:flex-none">
                        <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-2.5" />
                        <input
                          type="text"
                          placeholder="Buscar y filtrar"
                          className="bg-bg-card border border-border-card rounded-xl pl-8 pr-3 py-1.5 text-xs font-mono text-text-main focus:outline-none focus:border-primary w-full sm:w-auto"
                        />
                      </div>
                      <select className="bg-bg-card border border-border-card rounded-xl px-3 py-1.5 text-xs font-mono text-text-main">
                        <option>Todos los estados</option>
                        <option>Revisado</option>
                        <option>Pendiente</option>
                        <option>Completado</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-border-card text-xs font-mono text-text-muted flex justify-between">
                      <span>Registros</span>
                      <span>Nombre / Estado / Acción</span>
                    </div>
                    <div className="divide-y divide-border-card text-xs font-mono">
                      {historyList.map((r, i) => (
                        <div key={i} className="p-4 flex items-center justify-between hover:bg-bg-elevated transition">
                          <div className="truncate pr-3">
                            <p className="text-text-main font-semibold truncate">{r.targetType}: {r.redactedInput?.slice(0, 45)}</p>
                            <span className="text-[10px] text-text-muted">{new Date(r.createdAt).toLocaleString()}</span>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedRecord(r);
                              setActiveScreen('10 Detalle de análisis');
                            }}
                            className="text-lavender hover:underline flex items-center gap-1 shrink-0 font-semibold"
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
                    <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                    <p className="text-xs text-text-muted">Informe preventivo y señales que requieren revisión</p>
                  </div>

                  <div className="bg-bg-card border border-alert/40 rounded-2xl p-6 space-y-5 bg-alert/5 shadow-md">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-mono text-alert uppercase font-bold">Veredicto Preventivo</span>
                        <h2 className="text-lg font-bold text-text-main">
                          {selectedRecord ? selectedRecord.verdict : 'Riesgo alto detectado'}
                        </h2>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-mono font-bold text-lavender">
                          {selectedRecord ? selectedRecord.riskScore : 88} / 100
                        </span>
                        <p className="text-[10px] font-mono text-text-muted">índice ilustrativo</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-input border border-border-card font-mono text-xs text-lavender break-all">
                      {selectedRecord ? selectedRecord.redactedInput : 'dominio-ejemplo.invalid'}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-mono font-bold text-text-main uppercase">Indicadores de riesgo</h3>
                      <p className="text-xs text-text-muted">Señales que requieren revisión</p>
                      <ul className="space-y-1.5 text-xs font-mono text-text-main">
                        {(selectedRecord?.indicators || ['Suplantación de identidad', 'Lenguaje de urgencia', 'Reputación no concluyente']).map((ind, i) => (
                          <li key={i} className="flex items-center gap-2 p-2 rounded-lg bg-bg-input border border-border-card">
                            <span className="text-alert font-bold">•</span> {ind}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-bg-input border border-border-card space-y-1">
                      <h4 className="text-xs font-bold text-lavender uppercase">Recomendaciones</h4>
                      <p className="text-xs text-text-main">
                        {selectedRecord ? selectedRecord.summary : 'Verificar mediante canales oficiales'}
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => alert('Informe exportado en formato de seguridad.')}
                        className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition flex items-center justify-center gap-2"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Guardar informe</span>
                      </button>
                    </div>
                  </div>

                  {/* SECCIÓN EXCLUSIVA DE CONSUMO DE APIS EXTERNAS REALES DE COSTA RICA */}
                  {activeScreen === '31 Reputación externa' && (
                    <div className="space-y-4 pt-4 border-t border-border-card">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-lavender" />
                        <div>
                          <h3 className="text-sm font-bold text-text-main">APIs Externas Oficiales de Costa Rica</h3>
                          <p className="text-[11px] text-text-muted">Verificación en vivo con Ministerio de Hacienda y Banco Central (BCCR)</p>
                        </div>
                      </div>

                      {/* Tarjeta 1: Consulta Tributaria Ministerio de Hacienda */}
                      <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-safe animate-pulse"></span>
                            <span className="text-xs font-bold font-mono text-lavender">MINISTERIO DE HACIENDA (ATV)</span>
                          </div>
                          <span className="text-[10px] font-mono text-text-muted">api.hacienda.go.cr</span>
                        </div>

                        <form onSubmit={handleQueryHacienda} className="flex gap-2">
                          <input
                            type="text"
                            value={haciendaCedula}
                            onChange={(e) => setHaciendaCedula(e.target.value)}
                            placeholder="Cédula física o jurídica (ej: 3101012019)"
                            className="flex-1 bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                          />
                          <button
                            type="submit"
                            disabled={haciendaLoading}
                            className="px-4 py-2 bg-bg-elevated hover:bg-primary/20 border border-border-card text-lavender text-xs font-bold rounded-xl transition font-mono"
                          >
                            {haciendaLoading ? 'Consultando...' : 'Verificar Cédula'}
                          </button>
                        </form>

                        {haciendaResult && (
                          <div className="p-3.5 rounded-xl bg-bg-input border border-border-card font-mono text-xs space-y-2">
                            {haciendaResult.registered ? (
                              <>
                                <div className="flex items-center justify-between">
                                  <span className="text-text-muted">Razón Social:</span>
                                  <span className="text-safe font-bold">{haciendaResult.nombreLegal}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-text-muted">Tipo Identificación:</span>
                                  <span className="text-text-main">{haciendaResult.tipoIdentificacion}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-text-muted">Estado Tributario:</span>
                                  <span className="text-safe px-2 py-0.5 rounded bg-safe/10 border border-safe/30 font-bold">
                                    {haciendaResult.estadoTributario} (Moroso: {haciendaResult.moroso})
                                  </span>
                                </div>
                                <div className="text-[11px] text-text-muted pt-1 border-t border-border-card">
                                  Régimen: {haciendaResult.regimen} · Admin: {haciendaResult.administracion}
                                </div>
                              </>
                            ) : (
                              <div className="text-alert">
                                {haciendaResult.message || 'Cédula no inscrita en Ministerio de Hacienda.'}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Tarjeta 2: Tipo de Cambio Oficial BCCR */}
                      <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-primary" />
                            <span className="text-xs font-bold font-mono text-lavender">TIPO DE CAMBIO BCCR (BANCO CENTRAL)</span>
                          </div>
                          <span className="text-[10px] font-mono text-text-muted">OFICIAL CR</span>
                        </div>

                        {bccrData ? (
                          <div className="grid grid-cols-2 gap-3 font-mono text-center">
                            <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                              <span className="text-[10px] text-text-muted block">COMPRA</span>
                              <span className="text-base font-bold text-safe">₡{bccrData.compra}</span>
                            </div>
                            <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                              <span className="text-[10px] text-text-muted block">VENTA</span>
                              <span className="text-base font-bold text-lavender">₡{bccrData.venta}</span>
                            </div>
                            <div className="col-span-2 text-[10px] text-text-muted">
                              Referencia oficial del BCCR · Fecha: {bccrData.fecha}
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-text-muted font-mono text-center py-2">
                            Cargando tipo de cambio del Banco Central de Costa Rica...
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ---------------- 12 ACADEMIA DIGITAL ---------------- */}
              {activeScreen === '12 Academia digital' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Academia digital</h1>
                    <p className="text-xs text-text-muted">Entrenamiento ciudadano y módulos educativos</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-2 shadow-sm">
                      <span className="text-xs font-mono text-lavender font-bold">MÓDULO 01</span>
                      <h3 className="text-base font-bold text-text-main">Fundamentos de ciberdefensa</h3>
                      <p className="text-xs text-text-muted">Reconociendo el Phishing en Costa Rica</p>
                      <button
                        onClick={() => setActiveScreen('29 SafeCoach')}
                        className="text-xs font-mono text-primary hover:underline pt-2 block font-semibold"
                      >
                        Iniciar simulación →
                      </button>
                    </div>

                    <div className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-2 shadow-sm">
                      <span className="text-xs font-mono text-lavender font-bold">MÓDULO 02</span>
                      <h3 className="text-base font-bold text-text-main">Blindaje SINPE Móvil</h3>
                      <p className="text-xs text-text-muted">Validación de transferencias y ventas en línea</p>
                      <button
                        onClick={() => setActiveScreen('29 SafeCoach')}
                        className="text-xs font-mono text-primary hover:underline pt-2 block font-semibold"
                      >
                        Iniciar simulación →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 17 PERFIL (RF-19) ---------------- */}
              {activeScreen === '17 Perfil' && (
                <div className="max-w-md mx-auto space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Perfil</h1>
                    <p className="text-xs text-text-muted">Gestión de usuario y preferencias de privacidad (Ley 8968)</p>
                  </div>

                  {profileMsg && (
                    <div className="p-3 rounded-xl bg-safe/10 border border-safe/30 text-safe text-xs font-mono">
                      {profileMsg}
                    </div>
                  )}

                  <form onSubmit={handleUpdateProfile} className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4 shadow-sm">
                    <div>
                      <span className="text-xs font-mono text-text-muted block mb-1">Nombre Completo</span>
                      <input
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <span className="text-xs font-mono text-text-muted block mb-1">Correo (Inmutable)</span>
                      <p className="text-sm font-mono text-lavender p-2 bg-bg-input rounded-xl border border-border-card">
                        {user?.email || 'admin@safelink.cr'}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-mono text-text-muted block mb-1">Rol en SafeLink</span>
                      <p className="text-xs font-mono text-safe font-bold">
                        {user?.role || 'ROLE_ADMIN'}
                      </p>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                    >
                      Guardar Cambios de Perfil
                    </button>

                    <div className="pt-4 border-t border-border-card space-y-2">
                      <button
                        type="button"
                        onClick={() => setActiveScreen('20 Solicitud de baja')}
                        className="text-xs font-mono text-alert hover:underline block"
                      >
                        Solicitar baja o eliminación de datos →
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ---------------- 18 PRIVACIDAD / 19 TERMINOS / 20 SOLICITUD BAJA / 21 ESTADO BAJA ---------------- */}
              {['18 Política de privacidad', '19 Términos y condiciones', '20 Solicitud de baja', '21 Estado de baja'].includes(activeScreen) && (
                <div className="max-w-2xl mx-auto space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                    <p className="text-xs font-mono text-lavender">Marco de Transparencia y Ley 8968 (Costa Rica)</p>
                  </div>

                  <div className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4 text-xs leading-relaxed text-text-main shadow-sm">
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">01 Finalidad del servicio</h4>
                      <p className="text-text-muted">Orientación preventiva y educativa sobre vectores de fraude digital sin fines de monitoreo masivo.</p>
                    </div>
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">02 Tratamiento de datos</h4>
                      <p className="text-text-muted">Sanitización y anonimización de PII antes de cualquier procesamiento con modelos de inteligencia artificial.</p>
                    </div>
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">03 Derechos y responsabilidades</h4>
                      <p className="text-text-muted">Acceso, rectificación y eliminación en cualquier momento según las directrices de la Agencia de Protección de Datos.</p>
                    </div>
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">04 Contacto y solicitudes</h4>
                      <p className="text-text-muted">contacto@safelink.cr • Soporte técnico institucional</p>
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
                          className="w-full py-2.5 rounded-xl bg-alert/20 border border-alert/40 text-alert font-mono font-bold hover:bg-alert/30 transition"
                        >
                          Confirmar Solicitud de Baja
                        </button>
                      </div>
                    )}

                    {activeScreen === '21 Estado de baja' && (
                      <div className="p-4 rounded-xl bg-safe/10 border border-safe/30 text-safe font-mono font-bold">
                        ✓ Su solicitud de baja ha sido procesada con éxito en la base de datos bajo la Ley 8968.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ---------------- 23-27 AGENTES ESCÁNER (OpenRouter Texto + Visión Base64/URL) ---------------- */}
              {['23 MailGuard', '24 LinkGuard', '25 ScamGuard', '26 VisionGuard', '27 OfferGuard'].includes(activeScreen) && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-text-muted">Inspección contextualizada con IA vía OpenRouter (Costa Rica)</p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-bg-card border border-border-card text-safe">
                      ● {activeScreen.includes('VisionGuard') ? 'OPENROUTER VISION' : 'OPENROUTER AI'}
                    </span>
                  </div>

                  {/* Tarjeta de Entrada del Agente */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
                    <h3 className="text-xs font-mono font-bold text-text-muted uppercase">
                      {activeScreen.includes('MailGuard') ? 'Correo sospechoso (Remitente, asunto, encabezados y cuerpo)' :
                        (activeScreen.includes('LinkGuard') ? 'Enlace o dominio sospechoso' :
                        (activeScreen.includes('ScamGuard') ? 'Mensaje sospechoso (WhatsApp / SMS / Extorsión)' :
                        (activeScreen.includes('VisionGuard') ? 'Captura de comprobante SINPE Móvil (PNG/JPG o URL)' : 'Oferta laboral o comercial')))}
                    </h3>

                    {activeScreen.includes('VisionGuard') ? (
                      <div className="space-y-3">
                        <div className="border border-dashed border-border-card rounded-xl p-6 text-center bg-bg-input space-y-2">
                          <p className="text-xs font-mono text-text-muted">Subir captura PNG / JPG / WEBP (se envía en Base64 al modelo de Visión)</p>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                            className="text-xs font-mono text-text-muted file:bg-bg-elevated file:border-0 file:rounded-lg file:px-3 file:py-1.5 file:text-xs file:text-text-main file:cursor-pointer"
                          />
                          {receiptFile && (
                            <p className="text-xs font-mono text-safe pt-1">
                              Imagen lista: {receiptFile.name} ({Math.round(receiptFile.size / 1024)} KB)
                            </p>
                          )}
                        </div>
                        <input
                          type="url"
                          value={receiptImageUrl}
                          onChange={(e) => setReceiptImageUrl(e.target.value)}
                          placeholder="O pega la URL directa de la imagen del comprobante (https://...)"
                          className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                        />
                        <textarea
                          rows={2}
                          value={agentInput}
                          onChange={(e) => setAgentInput(e.target.value)}
                          placeholder="(Opcional) Notas o texto del comprobante SINPE Móvil..."
                          className="w-full bg-bg-input border border-border-card rounded-xl p-3 text-xs font-mono text-text-main focus:outline-none focus:border-primary resize-none"
                        />
                      </div>
                    ) : (
                      <textarea
                        rows={3}
                        value={agentInput}
                        onChange={(e) => setAgentInput(e.target.value)}
                        placeholder={
                          activeScreen.includes('MailGuard') ? 'Pega remitente, encabezados SPF/DKIM, asunto y contenido...' :
                          (activeScreen.includes('LinkGuard') ? 'Pega el enlace sospechoso (ej: http://bac-seguridad-actualizar-cr.com)...' :
                          (activeScreen.includes('ScamGuard') ? 'Pega el mensaje recibido en WhatsApp o SMS...' :
                          'Describe la oferta laboral o comercial recibida...'))
                        }
                        className="w-full bg-bg-input border border-border-card rounded-xl p-4 text-xs font-mono text-text-main focus:outline-none focus:border-primary resize-none"
                      />
                    )}

                    <button
                      onClick={() => handleRunAgent(activeScreen.toLowerCase())}
                      disabled={agentLoading}
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition flex items-center justify-center gap-2 shadow-md"
                    >
                      {agentLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Analizando con OpenRouter...</span>
                        </>
                      ) : (
                        <span>Consultar agente</span>
                      )}
                    </button>
                  </div>

                  {/* Tarjeta de Resultado con Bloqueador Activo si es Estafa */}
                  <div className={`border rounded-2xl p-5 sm:p-6 space-y-4 transition-all shadow-md ${
                    agentResult?.isBlocked
                      ? 'bg-alert/10 border-alert/60 shadow-[0_0_25px_rgba(255,157,171,0.25)]'
                      : 'bg-bg-card border-border-card'
                  }`}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        {agentResult?.isBlocked ? (
                          <div className="flex items-center gap-2 text-alert">
                            <ShieldAlert className="w-5 h-5 animate-bounce" />
                            <h3 className="text-sm font-bold tracking-wide uppercase">
                              🛑 AMENAZA NEUTRALIZADA Y BLOQUEADA DIRECTAMENTE
                            </h3>
                          </div>
                        ) : (
                          <h3 className="text-sm font-bold text-text-main">
                            Resultado del análisis {agentResult?.riskScore !== undefined ? `(${agentResult.verdict} · Riesgo ${agentResult.riskScore}/100)` : ''}
                          </h3>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {agentResult?.provider && (
                          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-bg-input border border-border-card text-lavender">
                            {agentResult.provider}
                          </span>
                        )}
                        <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
                          agentResult?.isBlocked
                            ? 'bg-alert text-white'
                            : 'bg-bg-elevated text-safe'
                        }`}>
                          {agentResult?.isBlocked ? 'ACCESO BLOQUEADO' : 'Orientación preventiva'}
                        </span>
                      </div>
                    </div>

                    {agentResult?.isBlocked && (
                      <div className="p-3.5 bg-bg-main border border-alert/40 rounded-xl space-y-1">
                        <span className="text-xs font-mono text-alert font-bold block">ESCUDO SAFELINK AI ACTIVO:</span>
                        <p className="text-xs text-text-main">
                          Se detectó un patrón de estafa inminente. El contenido ha sido neutralizado de inmediato para impedir que el usuario abra enlaces maliciosos, marque números de extorsión o comparta credenciales bancarias.
                        </p>
                      </div>
                    )}

                    <div className="space-y-3 pt-1">
                      <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                        <span className="text-xs font-mono text-lavender block mb-1 font-bold">Indicadores identificados:</span>
                        <p className="text-xs text-text-main font-mono">
                          {agentResult?.indicators?.length ? agentResult.indicators.join(' • ') : 'Ingrese un contenido arriba y presione "Consultar agente" para ver los hallazgos en tiempo real.'}
                        </p>
                      </div>

                      <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                        <span className="text-xs font-mono text-lavender block mb-1 font-bold">Explicación y recomendación preventiva:</span>
                        <p className="text-xs text-text-main">
                          {agentResult?.summary || 'Orientación preventiva contextualizada para Costa Rica.'}
                        </p>
                      </div>

                      {agentResult?.forensicChecks && (
                        <div className="p-3 bg-bg-input border border-border-card rounded-xl text-[11px] font-mono text-text-muted space-y-1">
                          <span className="text-safe font-bold block">Metadatos Forenses VisionGuard:</span>
                          <p>Modelo Visión: {agentResult.forensicChecks.visionModel} · Origen: {agentResult.forensicChecks.inputSource} · Integridad: {agentResult.forensicChecks.metadataIntegrity}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 28 SAFEASSISTANT CHAT (OpenRouter Texto) ---------------- */}
              {activeScreen === '28 SafeAssistant' && (
                <div className="space-y-4 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">SafeAssistant Chat</h1>
                      <p className="text-xs text-text-muted">Chatbot ciudadano 24/7 conectado a OpenRouter para Costa Rica</p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-bg-card border border-border-card text-safe">● OPENROUTER AI</span>
                  </div>

                  <div className="bg-bg-card border border-border-card rounded-2xl p-4 sm:p-5 space-y-3 max-h-[420px] overflow-y-auto shadow-sm">
                    {chatMessages.map((msg, idx) => (
                      <div key={idx} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs space-y-2 ${
                          msg.sender === 'user'
                            ? 'bg-primary text-white'
                            : 'bg-bg-input border border-border-card text-text-main'
                        }`}>
                          <p className="leading-relaxed">{msg.text}</p>
                          {msg.tips && msg.tips.length > 0 && (
                            <ul className="pt-2 border-t border-border-card space-y-1 text-[11px] font-mono text-lavender">
                              {msg.tips.map((tip, tIdx) => (
                                <li key={tIdx}>• {tip}</li>
                              ))}
                            </ul>
                          )}
                          {msg.provider && (
                            <span className="block text-[10px] font-mono text-text-muted pt-1">{msg.provider}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSendChat} className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Pregunta sobre SINPE Móvil, Hacienda, llamadas carcelarias o bancos de CR..."
                      className="flex-1 bg-bg-card border border-border-card rounded-xl px-4 py-2.5 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading}
                      className="px-5 py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                    >
                      {chatLoading ? '...' : 'Enviar'}
                    </button>
                  </form>
                </div>
              )}

              {/* ---------------- 29 SAFECOACH EDUCATIVO (OpenRouter Texto) ---------------- */}
              {activeScreen === '29 SafeCoach' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">SafeCoach Educativo</h1>
                      <p className="text-xs text-text-muted">Micro-cápsulas y quizzes interactivos de ciberseguridad (OpenRouter)</p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => loadCoachScenario('SINPE_MOVIL')}
                        disabled={coachLoading}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                          coachCategory === 'SINPE_MOVIL' ? 'bg-primary text-white border-primary' : 'bg-bg-card text-text-muted border-border-card'
                        }`}
                      >
                        SINPE Móvil
                      </button>
                      <button
                        onClick={() => loadCoachScenario('PHISHING_BANCARIO')}
                        disabled={coachLoading}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                          coachCategory === 'PHISHING_BANCARIO' ? 'bg-primary text-white border-primary' : 'bg-bg-card text-text-muted border-border-card'
                        }`}
                      >
                        Phishing Bancario
                      </button>
                      <button
                        onClick={() => loadCoachScenario('ESTAFA_HACIENDA')}
                        disabled={coachLoading}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                          coachCategory === 'ESTAFA_HACIENDA' ? 'bg-primary text-white border-primary' : 'bg-bg-card text-text-muted border-border-card'
                        }`}
                      >
                        Hacienda CR
                      </button>
                    </div>
                  </div>

                  {coachLoading ? (
                    <div className="p-6 bg-bg-card border border-border-card rounded-2xl text-center text-xs font-mono text-lavender">
                      Generando micro-cápsula y quiz con OpenRouter...
                    </div>
                  ) : coachScenario?.scenario ? (
                    <div className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-5 shadow-sm">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs font-mono text-lavender font-bold uppercase">Micro-cápsula y Escenario</span>
                        {coachScenario.provider && (
                          <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-input border border-border-card text-lavender">
                            {coachScenario.provider}
                          </span>
                        )}
                      </div>

                      {coachScenario.scenario.microCapsule && (
                        <div className="p-3.5 rounded-xl bg-bg-elevated border border-primary/30 text-xs text-text-main">
                          <span className="font-mono text-[11px] font-bold text-lavender block mb-1">💡 CÁPSULA PREVENTIVA:</span>
                          {coachScenario.scenario.microCapsule}
                        </div>
                      )}

                      <div className="space-y-2">
                        <h2 className="text-lg font-bold text-text-main">{coachScenario.scenario.title}</h2>
                        <p className="text-xs text-text-muted leading-relaxed">{coachScenario.scenario.context}</p>
                      </div>

                      <div className="space-y-2.5">
                        {coachScenario.scenario.options.map((opt) => {
                          const isSelected = coachSelectedOption?.id === opt.id;
                          return (
                            <button
                              key={opt.id}
                              onClick={() => setCoachSelectedOption(opt)}
                              className={`w-full text-left p-4 rounded-xl border text-xs transition ${
                                isSelected
                                  ? (opt.isSecure ? 'bg-safe/10 border-safe text-text-main' : 'bg-alert/10 border-alert text-text-main')
                                  : 'bg-bg-input border-border-card text-text-main hover:border-primary'
                              }`}
                            >
                              <span className="font-mono font-bold text-lavender mr-2">[{opt.id}]</span>
                              {opt.text}
                            </button>
                          );
                        })}
                      </div>

                      {coachSelectedOption && (
                        <div className={`p-4 rounded-xl border text-xs space-y-2 ${
                          coachSelectedOption.isSecure
                            ? 'bg-safe/10 border-safe/40 text-safe'
                            : 'bg-alert/10 border-alert/40 text-alert'
                        }`}>
                          <p className="font-bold">{coachSelectedOption.feedback}</p>
                          <p className="text-text-main font-mono text-[11px] pt-1 border-t border-border-card">
                            Táctica analizada: {coachScenario.scenario.tacticAnalysis}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              )}

              {/* ---------------- 30 THREATINTEL CR (OpenRouter + IoCs Costa Rica) ---------------- */}
              {activeScreen === '30 ThreatIntel' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">ThreatIntel CR</h1>
                      <p className="text-xs text-text-muted">Monitoreo de IoCs y síntesis ejecutiva con OpenRouter para Costa Rica</p>
                    </div>
                    <button
                      onClick={loadThreatIntel}
                      disabled={threatLoading}
                      className="text-xs font-mono px-3 py-1 rounded-full bg-bg-card border border-border-card text-safe hover:border-primary transition"
                    >
                      {threatLoading ? 'Actualizando...' : '● ACTUALIZAR'}
                    </button>
                  </div>

                  {threatOverview?.data ? (
                    <>
                      <div className="bg-bg-card border border-primary/40 rounded-2xl p-5 space-y-2 shadow-sm">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-xs font-mono font-bold text-lavender uppercase">Síntesis de Inteligencia IA (Costa Rica)</span>
                          {threatOverview.provider && (
                            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-input border border-border-card text-lavender">
                              {threatOverview.provider}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-main leading-relaxed">{threatOverview.data.aiSummary}</p>
                        {threatOverview.data.recommendedCitizenAlert && (
                          <p className="text-xs font-mono text-safe pt-2 border-t border-border-card">
                            Alerta prioritaria: {threatOverview.data.recommendedCitizenAlert}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-bg-card border border-border-card rounded-2xl p-4">
                          <span className="text-xs font-mono text-text-muted">Escaneos hoy</span>
                          <p className="text-2xl font-bold font-mono text-lavender">{threatOverview.data.totalScansToday}</p>
                        </div>
                        <div className="bg-bg-card border border-border-card rounded-2xl p-4">
                          <span className="text-xs font-mono text-text-muted">Alertas activas CR</span>
                          <p className="text-2xl font-bold font-mono text-alert">{threatOverview.data.crCommunityAlertsActive}</p>
                        </div>
                        <div className="bg-bg-card border border-border-card rounded-2xl p-4">
                          <span className="text-xs font-mono text-text-muted">IoCs monitoreados</span>
                          <p className="text-2xl font-bold font-mono text-safe">{threatOverview.data.latestIoCs?.length || 0}</p>
                        </div>
                      </div>

                      <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3">
                        <h3 className="text-xs font-mono font-bold text-lavender uppercase">Vectores predominantes e IoCs activos</h3>
                        {(threatOverview.data.topThreatsCR || []).map((t, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-text-main">{t.category}</span>
                              <span className="text-lavender font-bold">{t.percentage}% ({t.trend})</span>
                            </div>
                            <div className="h-2 bg-bg-input rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-primary to-lavender" style={{ width: `${t.percentage}%` }}></div>
                            </div>
                          </div>
                        ))}
                        <div className="pt-3 border-t border-border-card space-y-2 font-mono text-xs">
                          {(threatOverview.data.latestIoCs || []).map((ioc, idx) => (
                            <div key={idx} className="p-2.5 bg-bg-input border border-border-card rounded-xl flex items-center justify-between gap-2">
                              <span className="truncate"><strong className="text-lavender">[{ioc.type}]</strong> {ioc.value}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-alert/20 text-alert font-bold shrink-0">{ioc.severity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-6 bg-bg-card border border-border-card rounded-2xl text-center text-xs font-mono text-text-muted">
                      Cargando ThreatIntel CR...
                    </div>
                  )}
                </div>
              )}

            </main>

            {/* BARRA INFERIOR / FOOTER FIEL AL MOCKUP */}
            <footer className="border-t border-border-card px-4 sm:px-6 py-3 bg-bg-card flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-text-muted">
              <div className="flex items-center gap-4">
                <button onClick={() => setActiveScreen('04 Dashboard usuario')} className="hover:text-lavender">Inicio</button>
                <button onClick={() => setActiveScreen('08 Centro de análisis')} className="hover:text-lavender">Analizar</button>
                <button onClick={() => setActiveScreen('17 Perfil')} className="hover:text-lavender">Perfil</button>
              </div>
              <div className="text-center sm:text-right">
                Johandy Balitan / FWD Costa Rica / Prototipo estático · datos ficticios
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
