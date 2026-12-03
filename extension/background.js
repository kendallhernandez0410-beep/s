/**
 * SafeLink Shield - Background Service Worker (Manifest V3)
 * Agrega menú contextual clic derecho para escanear cualquier texto o enlace
 * directamente contra el backend de SafeLink AI y bloquear amenazas en tiempo real.
 */

const API_BASE = 'http://localhost:5000';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'safelink-scan-selection',
    title: '🛡️ Analizar texto con SafeLink AI',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'safelink-scan-link',
    title: '🛡️ Verificar enlace con SafeLink AI',
    contexts: ['link']
  });
});

async function scanWithBackend(type, content) {
  const response = await fetch(`${API_BASE}/api/analysis/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type,
      content,
      channel: 'EXTENSION'
    })
  });
  return response.json();
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;

  const isLink = info.menuItemId === 'safelink-scan-link';
  const targetContent = isLink ? info.linkUrl : info.selectionText;
  const targetType = isLink ? 'URL' : 'TEXT_MESSAGE';

  if (!targetContent) return;

  try {
    const result = await scanWithBackend(targetType, targetContent);
    if (result?.success && result?.data) {
      chrome.tabs.sendMessage(tab.id, {
        action: 'SAFELINK_SCAN_RESULT',
        payload: result.data,
        scannedContent: targetContent
      }).catch(() => {});
    }
  } catch (err) {
    chrome.tabs.sendMessage(tab.id, {
      action: 'SAFELINK_TOAST',
      message: 'No se pudo conectar con SafeLink AI Backend (http://localhost:5000).'
    }).catch(() => {});
  }
});

// Mensajes enviados desde content.js (auto-escaneo de URL sospechosa)
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.action === 'AUTO_SCAN_URL' && msg.url) {
    scanWithBackend('URL', msg.url)
      .then((data) => sendResponse(data))
      .catch(() => sendResponse({ success: false }));
    return true;
  }
});
