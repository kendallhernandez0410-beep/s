// Agente 4: VisionGuard OCR
// Extracción real de texto OCR con Tesseract.js y validación forense de comprobantes SINPE Móvil (Costa Rica)
// Enriquecido con OpenRouter API cuando OPENROUTER_API_KEY está configurada

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');

/**
 * Extrae texto real de una imagen PNG/JPG usando Tesseract.js
 */
async function extractTextWithTesseract(fileBuffer) {
  if (!fileBuffer || !Buffer.isBuffer(fileBuffer) || fileBuffer.length < 32) {
    return { ocrUsed: false, extractedText: '', confidence: 0 };
  }

  // Verificar firma mágica de PNG / JPEG / WEBP para evitar errores con buffers no gráficos
  const isPng = fileBuffer[0] === 0x89 && fileBuffer[1] === 0x50 && fileBuffer[2] === 0x4e && fileBuffer[3] === 0x47;
  const isJpg = fileBuffer[0] === 0xff && fileBuffer[1] === 0xd8;
  const isWebp = fileBuffer.slice(0, 4).toString('ascii') === 'RIFF';

  if (!isPng && !isJpg && !isWebp) {
    return { ocrUsed: false, extractedText: '', confidence: 0 };
  }

  try {
    const Tesseract = require('tesseract.js');
    const { data } = await Tesseract.recognize(fileBuffer, 'spa+eng', {
      logger: () => {}
    });
    return {
      ocrUsed: true,
      extractedText: (data?.text || '').trim(),
      confidence: Math.round(Number(data?.confidence || 0))
    };
  } catch (err) {
    return {
      ocrUsed: false,
      extractedText: '',
      confidence: 0,
      ocrError: err.message
    };
  }
}

async function analyzeReceipt({ fileBuffer, fileName, simulatedText }) {
  const findings = [];
  let riskScore = 0;

  // 1. Intentar extracción OCR real con Tesseract.js si se subió una imagen
  const ocrResult = await extractTextWithTesseract(fileBuffer);
  const rawCombined = [ocrResult.extractedText, simulatedText, fileName].filter(Boolean).join(' ');
  const sanitizedOcr = redactPII(ocrResult.extractedText || simulatedText || '');
  const textToScan = rawCombined.toLowerCase();

  if (ocrResult.ocrUsed && ocrResult.extractedText) {
    findings.push(`OCR Tesseract ejecutado con éxito (confianza ${ocrResult.confidence}%): texto extraído y sanitizado según Ley 8968.`);
  }

  // 2. Validaciones del estándar de comprobante SINPE de Costa Rica (BCCR)
  const isSinpeContext =
    textToScan.includes('sinpe') ||
    textToScan.includes('banco') ||
    textToScan.includes('comprobante') ||
    textToScan.includes('transferencia') ||
    textToScan.includes('colones');

  if (isSinpeContext) {
    const hasComprobanteId = /comprobante|referencia|n[uú]m[:.\s]*\d+|\b\d{6,}\b/i.test(textToScan);
    const hasDate = /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(textToScan);
    const hasAmount = /crc|¢|₡|colones|\$\d+|\d{1,3}[.,]\d{3}/i.test(textToScan);

    if (!hasComprobanteId) {
      riskScore += 25;
      findings.push('Ausencia de número de comprobante o referencia bancaria auditable de BCCR.');
    }

    if (!hasDate) {
      riskScore += 20;
      findings.push('No se identifica sello de fecha y hora formal del sistema bancario nacional.');
    }

    if (!hasAmount) {
      riskScore += 15;
      findings.push('No se logra identificar un monto monetario legible en colones o dólares.');
    }

    // Señales de adulteración gráfica o edición
    if (textToScan.includes('edit') || textToScan.includes('whatsapp') || textToScan.includes('fake') || textToScan.includes('photoshop')) {
      riskScore += 50;
      findings.push('Metadatos o patrones de texto sugestivos de alteración o generación por plantillas no bancarias.');
    }
  } else {
    findings.push('El documento suministrado no contiene encabezados típicos de transferencias SINPE de entidades bancarias autorizadas en Costa Rica.');
    riskScore += 30;
  }

  // 3. Análisis complementario vía OpenRouter si OPENROUTER_API_KEY está configurada y hay texto legible
  let provider = ocrResult.ocrUsed ? 'Tesseract.js OCR + Forense CR' : 'Motor Forense SINPE CR';
  let aiRecommendation = null;

  if (sanitizedOcr.length > 10) {
    const aiResult = await askOpenRouterJson({
      systemPrompt: `Eres VisionGuard AI de SafeLink Costa Rica. Analizas el texto OCR (ya sanitizado de PII) de un comprobante de pago SINPE Móvil para detectar señales de falsificación o incoherencias.
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["hallazgo forense 1"], "recommendation": "orientación preventiva clara"}.`,
      userPrompt: `Nombre de archivo: ${fileName || 'comprobante.png'}\nTexto extraído: ${sanitizedOcr}`
    });

    if (aiResult.usedOpenRouter && aiResult.parsed) {
      provider = `${ocrResult.ocrUsed ? 'Tesseract.js OCR + ' : ''}OpenRouter (${aiResult.model})`;
      const aiScore = Number(aiResult.parsed.riskScore);
      if (!Number.isNaN(aiScore)) {
        riskScore = Math.max(riskScore, Math.min(100, Math.max(0, aiScore)));
      }
      if (Array.isArray(aiResult.parsed.findings)) {
        aiResult.parsed.findings.forEach(f => {
          if (typeof f === 'string' && f.trim() && !findings.includes(f.trim())) {
            findings.push(f.trim());
          }
        });
      }
      if (typeof aiResult.parsed.recommendation === 'string' && aiResult.parsed.recommendation.trim()) {
        aiRecommendation = aiResult.parsed.recommendation.trim();
      }
    }
  }

  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 65 ? 'ALTO_RIESGO' : (riskScore > 40 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'visionGuard',
    displayName: 'VisionGuard OCR',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    findings,
    recommendation: aiRecommendation || 'Regla de oro SafeLink: nunca entregue bienes o servicios basándose exclusivamente en capturas de pantalla. Compruebe siempre el saldo disponible en la aplicación oficial de su banco.',
    forensicChecks: {
      ocrEngine: ocrResult.ocrUsed ? 'Tesseract.js (spa+eng)' : 'Fallback sin imagen OCR',
      ocrConfidence: ocrResult.confidence,
      extractedPreview: sanitizedOcr.slice(0, 160),
      metadataIntegrity: riskScore < 40 ? 'COHERENTE' : 'SOSPECHOSO',
      bccrCompliance: isSinpeContext ? 'VERIFICADO_PARCIAL' : 'NO_APLICA'
    }
  };
}

module.exports = { analyzeReceipt, extractTextWithTesseract };
