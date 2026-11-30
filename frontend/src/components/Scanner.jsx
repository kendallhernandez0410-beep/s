import React, { useState } from 'react';
import { Search, Link as LinkIcon, Mail, MessageSquare, Image, Briefcase, AlertCircle, ShieldAlert, CheckCircle2, RefreshCw } from 'lucide-react';

export default function Scanner() {
  const [scanType, setScanType] = useState('URL');
  const [content, setContent] = useState('');
  const [extraSender, setExtraSender] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);

  const channels = [
    { id: 'URL', label: 'Enlace / Web', icon: LinkIcon, placeholder: 'Pegue el enlace o dominio (ej: bac-seguridad-cr.com)...' },
    { id: 'EMAIL', label: 'Correo Electrónico', icon: Mail, placeholder: 'Pegue el cuerpo o asunto del correo sospechoso...' },
    { id: 'TEXT_MESSAGE', label: 'SMS / WhatsApp', icon: MessageSquare, placeholder: 'Pegue el mensaje de texto, premio, aviso de llamada carcelaria...' },
    { id: 'JOB_OFFER', label: 'Oferta de Empleo', icon: Briefcase, placeholder: 'Detalle la propuesta laboral recibida por redes o mensajería...' },
    { id: 'IMAGE_RECEIPT', label: 'SINPE Comprobante', icon: Image, placeholder: 'Suba o describa el comprobante recibido para validación forense...' }
  ];

  const handleScan = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/analysis/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: scanType,
          content,
          channel: 'WEB',
          extra: { from: extraSender }
        })
      });

      const json = await res.json();
      if (json.success) {
        setResult(json.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const getVerdictStyle = (verdict) => {
    switch (verdict) {
      case 'ALTO_RIESGO':
        return {
          bg: 'border-[#FF9DAB]/40 bg-[#FF9DAB]/10',
          badge: 'bg-[#FF9DAB]/20 text-[#FF9DAB] border-[#FF9DAB]/40',
          title: 'Alto Riesgo Detectado',
          icon: ShieldAlert
        };
      case 'POSIBLE_RIESGO':
        return {
          bg: 'border-[#D8B4FE]/40 bg-[#D8B4FE]/10',
          badge: 'bg-[#D8B4FE]/20 text-[#D8B4FE] border-[#D8B4FE]/40',
          title: 'Posible Riesgo - Señales que Requieren Revisión',
          icon: AlertCircle
        };
      default:
        return {
          bg: 'border-[#4EDEA3]/40 bg-[#4EDEA3]/10',
          badge: 'bg-[#4EDEA3]/20 text-[#4EDEA3] border-[#4EDEA3]/40',
          title: 'Estado Seguro Preliminar',
          icon: CheckCircle2
        };
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      {/* Hero del Escáner */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8F5FF] tracking-tight">
          Verificación Preventiva de <span className="text-[#D8B4FE]">Amenazas Digitales</span>
        </h1>
        <p className="text-sm text-gray-400 max-w-xl mx-auto leading-relaxed">
          Proteja sus finanzas personales y datos confidenciales en Costa Rica. Analice enlaces, correos bancarios y transferencias de SINPE Móvil antes de actuar.
        </p>
      </div>

      {/* Selector de Canales */}
      <div className="flex flex-wrap justify-center gap-2 p-1.5 bg-[#111111] border border-[#222222] rounded-2xl">
        {channels.map((chan) => {
          const Icon = chan.icon;
          const isSelected = scanType === chan.id;
          return (
            <button
              key={chan.id}
              onClick={() => {
                setScanType(chan.id);
                setResult(null);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                isSelected
                  ? 'bg-[#222222] text-[#D8B4FE] border border-[#A855F7]/40 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                  : 'text-gray-400 hover:text-[#F8F5FF] hover:bg-[#1a1a1a]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{chan.label}</span>
            </button>
          );
        })}
      </div>

      {/* Formulario de Consulta */}
      <form onSubmit={handleScan} className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4 shadow-xl">
        {scanType === 'EMAIL' && (
          <div>
            <label className="block text-xs font-mono text-gray-400 mb-1">REMITENTE (OPCIONAL):</label>
            <input
              type="text"
              value={extraSender}
              onChange={(e) => setExtraSender(e.target.value)}
              placeholder="ejemplo: soporte@bac-seguridad-cr.com"
              className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-sm text-[#F8F5FF] focus:outline-none focus:border-[#A855F7] font-mono"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-mono text-gray-400 mb-1">
            CONTENIDO A VERIFICAR (SANITIZACIÓN AUTOMÁTICA PII - LEY 8968):
          </label>
          <textarea
            rows={scanType === 'URL' ? 2 : 4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={channels.find(c => c.id === scanType)?.placeholder}
            className="w-full bg-[#000000] border border-[#222222] rounded-xl p-4 text-sm text-[#F8F5FF] focus:outline-none focus:border-[#A855F7] font-mono leading-relaxed resize-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-[11px] text-gray-500 italic">
            * Orientación preventiva, no constituye garantía judicial absoluta.
          </p>
          <button
            type="submit"
            disabled={isLoading || !content.trim()}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] disabled:opacity-50 text-[#F8F5FF] text-sm font-semibold transition shadow-[0_0_15px_rgba(168,85,247,0.3)]"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Analizando...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Inspeccionar Ahora</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Tarjeta de Resultado */}
      {result && (
        <div className={`p-6 rounded-2xl border transition-all ${getVerdictStyle(result.verdict).bg}`}>
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              {React.createElement(getVerdictStyle(result.verdict).icon, {
                className: `w-7 h-7 ${result.verdict === 'ALTO_RIESGO' ? 'text-[#FF9DAB]' : (result.verdict === 'POSIBLE_RIESGO' ? 'text-[#D8B4FE]' : 'text-[#4EDEA3]')}`
              })}
              <div>
                <h3 className="text-lg font-bold text-[#F8F5FF]">{getVerdictStyle(result.verdict).title}</h3>
                <p className="text-xs font-mono text-gray-400">AGENTE RESPONSABLE: {result.agentUsed}</p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs font-mono text-gray-400 block">SCORE DE RIESGO:</span>
              <span className="text-2xl font-mono font-bold text-[#D8B4FE]">{result.riskScore}/100</span>
            </div>
          </div>

          {/* Resumen & Recomendación */}
          <div className="bg-[#111111]/80 rounded-xl p-4 border border-[#222222] mb-4">
            <h4 className="text-xs font-semibold text-[#D8B4FE] uppercase tracking-wider mb-1">
              Orientación Preventiva y Consejo:
            </h4>
            <p className="text-sm text-gray-200 leading-relaxed">{result.summary}</p>
          </div>

          {/* Indicadores Identificados */}
          {result.indicators && result.indicators.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-mono text-gray-400 uppercase tracking-wider block">
                Señales Identificadas en el Análisis:
              </span>
              <ul className="space-y-1.5">
                {result.indicators.map((ind, i) => (
                  <li key={i} className="text-xs font-mono text-gray-300 flex items-start gap-2 bg-[#000000]/60 p-2 rounded-lg border border-[#222222]">
                    <span className="text-[#A855F7] font-bold">›</span>
                    <span>{ind}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
