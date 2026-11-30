import React, { useState, useEffect } from 'react';
import { Flag, Send, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [incidentType, setIncidentType] = useState('Falso Comprobante SINPE');
  const [suspectEntity, setSuspectEntity] = useState('');
  const [scamEvidence, setScamEvidence] = useState('');
  const [lossAmountCrc, setLossAmountCrc] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch('/api/reports')
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setReports(json.data);
      });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!scamEvidence.trim()) return;

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentType,
          suspectEntity,
          scamEvidence,
          lossAmountCrc
        })
      });
      const data = await res.json();
      if (data.success) {
        setReports((prev) => [data.data, ...prev]);
        setScamEvidence('');
        setSuspectEntity('');
        setLossAmountCrc('');
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      <div>
        <h1 className="text-3xl font-extrabold text-[#F8F5FF] tracking-tight">
          Reporte Ciudadano de <span className="text-[#D8B4FE]">Incidentes</span>
        </h1>
        <p className="text-sm text-gray-400">
          Su reporte anónimo ayuda a alimentar ThreatIntel CR y alertar a otros ciudadanos.
        </p>
      </div>

      {/* Formulario de Reporte */}
      <form onSubmit={handleSubmit} className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono text-gray-400 mb-1">CATEGORÍA DEL INCIDENTE:</label>
            <select
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value)}
              className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-sm text-[#F8F5FF] focus:outline-none focus:border-[#A855F7]"
            >
              <option value="Falso Comprobante SINPE">Falso Comprobante SINPE Móvil</option>
              <option value="Phishing Bancario">Phishing Bancario (BAC / BNCR / BCR)</option>
              <option value="SMS Hacienda">SMS Falso Ministerio de Hacienda</option>
              <option value="Llamada Carcelaria">Llamada de Intimidación o Carcelaria</option>
              <option value="Oferta Laboral Falsa">Oferta Laboral Falsa / Esquema Piramidal</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono text-gray-400 mb-1">ENTIDAD O NÚMERO SOSPECHOSO:</label>
            <input
              type="text"
              value={suspectEntity}
              onChange={(e) => setSuspectEntity(e.target.value)}
              placeholder="ejemplo: +506 6123-9988 o bac-seguridad.cr"
              className="w-full bg-[#000000] border border-[#222222] rounded-xl px-4 py-2.5 text-sm text-[#F8F5FF] focus:outline-none focus:border-[#A855F7] font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono text-gray-400 mb-1">DESCRIPCIÓN DE LO OCURRIDO:</label>
          <textarea
            rows={3}
            value={scamEvidence}
            onChange={(e) => setScamEvidence(e.target.value)}
            placeholder="Describa el mensaje recibido o cómo intentaron solicitarle información personal..."
            className="w-full bg-[#000000] border border-[#222222] rounded-xl p-4 text-sm text-[#F8F5FF] focus:outline-none focus:border-[#A855F7] resize-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <p className="text-[11px] text-gray-500">
            * Se aplicará redacción automática de datos sensibles bajo la Ley 8968.
          </p>
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-[#F8F5FF] text-sm font-semibold transition"
          >
            <Send className="w-4 h-4" />
            <span>Enviar Reporte Comunitario</span>
          </button>
        </div>

        {submitted && (
          <div className="p-3 rounded-xl bg-[#4EDEA3]/20 border border-[#4EDEA3]/40 text-[#4EDEA3] text-xs font-mono flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            Reporte ingresado exitosamente para análisis de la comunidad.
          </div>
        )}
      </form>

      {/* Lista de Reportes Comunitarios */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-[#F8F5FF]">Reportes Comunitarios Recientes</h2>
        <div className="space-y-3">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="p-4 rounded-xl bg-[#111111] border border-[#222222] flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#D8B4FE]">{rep.incidentType}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#222222] text-gray-400">
                    {rep.suspectEntity}
                  </span>
                </div>
                <p className="text-xs text-gray-300">{rep.scamEvidence}</p>
              </div>
              <span className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold shrink-0 ${
                rep.status === 'CONFIRMADO' 
                  ? 'bg-[#FF9DAB]/20 text-[#FF9DAB] border border-[#FF9DAB]/30' 
                  : 'bg-[#D8B4FE]/20 text-[#D8B4FE] border border-[#D8B4FE]/30'
              }`}>
                {rep.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
