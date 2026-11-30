import React, { useState, useEffect } from 'react';
import { ShieldAlert, TrendingUp, AlertOctagon, CheckCircle2 } from 'lucide-react';

export default function ThreatIntel() {
  const [intel, setIntel] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/agents/threat-intel/overview')
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setIntel(json.data.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center text-gray-400 font-mono">
        Cargando indicadores de amenaza en Costa Rica...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#F8F5FF] tracking-tight">
            ThreatIntel <span className="text-[#D8B4FE]">Costa Rica</span>
          </h1>
          <p className="text-sm text-gray-400">
            Monitor de inteligencia y vectores de fraude digital activos en el país.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-[#111111] border border-[#222222] text-[#D8B4FE]">
            Alertas Comunitarias: <strong className="text-[#F8F5FF]">{intel?.crCommunityAlertsActive || 3}</strong>
          </span>
          <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-[#111111] border border-[#222222] text-[#4EDEA3]">
            Consultas Hoy: <strong className="text-[#F8F5FF]">{intel?.totalScansToday || 1248}</strong>
          </span>
        </div>
      </div>

      {/* Grid de Vectores Más Frecuentes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#A855F7]" />
            <h2 className="text-base font-bold text-[#F8F5FF]">Vectores de Fraude Predominantes</h2>
          </div>
          <div className="space-y-4 pt-2">
            {intel?.topThreatsCR.map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gray-300">{item.category}</span>
                  <span className="text-[#D8B4FE] font-bold">{item.percentage}% ({item.trend})</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#222222] overflow-hidden">
                  <div
                    className="h-full bg-[#A855F7] rounded-full"
                    style={{ width: `${item.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Indicadores de Compromiso Recientes */}
        <div className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#FF9DAB]" />
            <h2 className="text-base font-bold text-[#F8F5FF]">Últimos IoCs Identificados</h2>
          </div>
          <div className="space-y-2.5 pt-2">
            {intel?.latestIoCs.map((ioc, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-xl bg-[#000000] border border-[#222222] text-xs font-mono"
              >
                <div>
                  <span className="text-[10px] text-gray-500 uppercase block">{ioc.type}</span>
                  <span className="text-[#F8F5FF] font-medium">{ioc.value}</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FF9DAB]/20 text-[#FF9DAB] border border-[#FF9DAB]/40">
                  {ioc.severity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
