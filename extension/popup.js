const API_BASE = 'http://localhost:5000';

const statusBadge = document.getElementById('status-badge');
const currentUrlEl = document.getElementById('current-url');
const btnScanTab = document.getElementById('btn-scan-tab');
const btnScanText = document.getElementById('btn-scan-text');
const scamInput = document.getElementById('scam-input');
const resultBox = document.getElementById('result-box');
const resultVerdict = document.getElementById('result-verdict');
const resultScore = document.getElementById('result-score');
const resultSummary = document.getElementById('result-summary');
const resultIndicators = document.getElementById('result-indicators');

let activeTab = null;

async function init() {
  // 1. Verificar conexión con SafeLink AI Backend
  try {
    const health = await fetch(`${API_BASE}/health`).then((r) => r.json());
    if (health?.status === 'ONLINE') {
      statusBadge.textContent = '● CONECTADO';
      statusBadge.className = 'badge online';
    } else {
      throw new Error('offline');
    }
  } catch {
    statusBadge.textContent = '● SIN CONEXIÓN';
    statusBadge.className = 'badge offline';
  }

  // 2. Obtener pestaña activa
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tabs[0] || null;
  currentUrlEl.textContent = activeTab?.url || 'No disponible';
}

function renderResult(report, scannedContent) {
  resultBox.classList.remove('hidden', 'blocked', 'safe');
  resultBox.classList.add(report.isBlocked ? 'blocked' : 'safe');

  resultVerdict.textContent = report.isBlocked
    ? '🛑 BLOQUEADO DIRECTAMENTE'
    : (report.verdict === 'POSIBLE_RIESGO' ? '⚠️ POSIBLE RIESGO' : '✅ VERIFICADO SEGURO');

  resultScore.textContent = `Riesgo: ${report.riskScore}/100`;
  resultSummary.textContent = report.summary || '';

  resultIndicators.innerHTML = '';
  const inds = report.indicators?.length ? report.indicators : ['Sin indicadores de fraude detectados.'];
  inds.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = `• ${item}`;
    resultIndicators.appendChild(li);
  });

  // Si es estafa bloqueada, activar el escudo rojo en vivo sobre la pestaña activa
  if (report.isBlocked && activeTab?.id) {
    chrome.tabs.sendMessage(activeTab.id, {
      action: 'SAFELINK_SCAN_RESULT',
      payload: report,
      scannedContent
    }).catch(() => {});
  }
}

async function runScan(type, content) {
  if (!content) return;
  btnScanTab.disabled = true;
  btnScanText.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/api/analysis/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type,
        content,
        channel: 'EXTENSION'
      })
    });
    const data = await res.json();
    if (data?.success && data?.data) {
      renderResult(data.data, content);
    }
  } catch {
    renderResult({
      isBlocked: false,
      verdict: 'POSIBLE_RIESGO',
      riskScore: 0,
      summary: 'No se pudo conectar con SafeLink Backend en http://localhost:5000.',
      indicators: ['Asegúrate de tener corriendo el servidor backend (npm start).']
    }, content);
  } finally {
    btnScanTab.disabled = false;
    btnScanText.disabled = false;
  }
}

btnScanTab.addEventListener('click', () => {
  if (activeTab?.url) {
    runScan('URL', activeTab.url);
  }
});

btnScanText.addEventListener('click', () => {
  const txt = scamInput.value.trim();
  if (txt) {
    runScan('TEXT_MESSAGE', txt);
  }
});

init();
