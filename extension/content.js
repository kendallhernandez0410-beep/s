/**
 * SafeLink Shield - Content Script (Bloqueador Activo en el Navegador)
 * Inyecta una pantalla de bloqueo Cyber Purple / Alerta Roja directamente sobre sitios
 * o mensajes clasificados como estafa (isBlocked: true) por el backend de SafeLink AI.
 */

const OVERLAY_ID = 'safelink-shield-blocking-overlay';
const TOAST_ID = 'safelink-shield-toast';

function removeExistingOverlay() {
  const existing = document.getElementById(OVERLAY_ID);
  if (existing) existing.remove();
}

function showToast(text, isWarning = false) {
  const prev = document.getElementById(TOAST_ID);
  if (prev) prev.remove();

  const toast = document.createElement('div');
  toast.id = TOAST_ID;
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 2147483647;
    background: #111111;
    color: #F8F5FF;
    border: 1px solid ${isWarning ? '#FF9DAB' : '#4EDEA3'};
    border-radius: 14px;
    padding: 14px 18px;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 13px;
    max-width: 360px;
    box-shadow: 0 12px 32px rgba(0,0,0,0.65);
  `;
  toast.innerHTML = `
    <div style="font-weight:700; color:${isWarning ? '#FF9DAB' : '#4EDEA3'}; margin-bottom:4px;">
      🛡️ SafeLink Shield CR
    </div>
    <div style="line-height:1.4;">${text}</div>
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 6500);
}

function renderBlockingOverlay(report, scannedContent) {
  removeExistingOverlay();

  const indicatorsHtml = (report.indicators || [])
    .map((ind) => `<li style="margin-bottom:6px;">• ${ind}</li>`)
    .join('');

  const overlay = document.createElement('div');
  overlay.id = OVERLAY_ID;
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    background: rgba(0, 0, 0, 0.94);
    backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    font-family: system-ui, -apple-system, sans-serif;
    color: #F8F5FF;
  `;

  overlay.innerHTML = `
    <div style="
      width: 100%;
      max-width: 560px;
      background: #111111;
      border: 2px solid #FF9DAB;
      border-radius: 22px;
      padding: 28px;
      box-shadow: 0 0 40px rgba(255, 157, 171, 0.3);
    ">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:14px;">
        <span style="background:#FF9DAB; color:#111111; font-weight:800; font-size:11px; padding:5px 10px; border-radius:999px; letter-spacing:0.5px;">
          🛑 AMENAZA BLOQUEADA POR SAFELINK AI
        </span>
        <span style="font-family:monospace; color:#D8B4FE; font-size:12px; font-weight:700;">
          Riesgo: ${report.riskScore}/100
        </span>
      </div>

      <h2 style="margin:0 0 8px 0; font-size:20px; color:#F8F5FF;">
        Posible estafa digital interceptada en Costa Rica
      </h2>
      <p style="margin:0 0 16px 0; font-size:13px; color:#d1d5db; line-height:1.5;">
        ${report.summary || 'SafeLink AI detectó indicadores críticos de suplantación o fraude y neutralizó la interacción para proteger tus credenciales.'}
      </p>

      <div style="background:#000000; border:1px solid #222222; border-radius:12px; padding:12px; margin-bottom:14px;">
        <div style="font-size:11px; color:#D8B4FE; font-family:monospace; font-weight:700; margin-bottom:6px;">
          CONTENIDO INTERCEPTADO:
        </div>
        <div style="font-size:12px; font-family:monospace; color:#FF9DAB; word-break:break-all;">
          ${String(scannedContent || report.redactedInput || '').slice(0, 180)}
        </div>
      </div>

      <div style="background:#000000; border:1px solid #222222; border-radius:12px; padding:12px; margin-bottom:20px;">
        <div style="font-size:11px; color:#D8B4FE; font-family:monospace; font-weight:700; margin-bottom:6px;">
          INDICADORES DETECTADOS (${report.agentUsed || 'SafeLink AI'}):
        </div>
        <ul style="margin:0; padding-left:14px; font-size:12px; color:#F8F5FF; line-height:1.45;">
          ${indicatorsHtml || '<li>• Patrón de fraude o phishing de alto riesgo</li>'}
        </ul>
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button id="safelink-btn-safe-exit" style="
          flex: 1;
          background: #A855F7;
          color: #FFFFFF;
          border: none;
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        ">
          Salir a sitio seguro (SafeLink)
        </button>
        <button id="safelink-btn-dismiss" style="
          background: transparent;
          color: #9ca3af;
          border: 1px solid #333333;
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 12px;
          cursor: pointer;
        ">
          Cerrar aviso bajo mi riesgo
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById('safelink-btn-safe-exit')?.addEventListener('click', () => {
    window.location.href = 'http://localhost:5173';
  });

  document.getElementById('safelink-btn-dismiss')?.addEventListener('click', () => {
    removeExistingOverlay();
  });
}

// Escuchar veredictos desde el menú clic derecho o el popup
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.action === 'SAFELINK_SCAN_RESULT' && msg.payload) {
    const report = msg.payload;
    if (report.isBlocked || report.riskScore >= 65 || report.verdict === 'ALTO_RIESGO') {
      renderBlockingOverlay(report, msg.scannedContent);
    } else if (report.verdict === 'POSIBLE_RIESGO') {
      showToast(`Precaución (${report.riskScore}/100): ${report.summary}`, true);
    } else {
      showToast(`Contenido verificado (${report.riskScore}/100): sin señales críticas de fraude.`, false);
    }
  } else if (msg?.action === 'SAFELINK_TOAST' && msg.message) {
    showToast(msg.message, true);
  }
});

// Auto-protección pasiva: si el dominio visitado contiene palabras bancarias/estatales de CR no oficiales, consulta automáticamente al backend
(function autoCheckSuspiciousUrl() {
  const currentUrl = window.location.href;
  const suspiciousPattern = /(bac|bncr|bancobcr|hacienda|sinpe|kolbi|oij)/i;
  const officialSafe = /(baccredomatic\.com|\.fi\.cr|\.go\.cr|localhost|127\.0\.0\.1|google\.com|github\.com)/i;

  if (suspiciousPattern.test(currentUrl) && !officialSafe.test(currentUrl)) {
    chrome.runtime.sendMessage({ action: 'AUTO_SCAN_URL', url: currentUrl }, (res) => {
      if (res?.success && res?.data?.isBlocked) {
        renderBlockingOverlay(res.data, currentUrl);
      }
    });
  }
})();
