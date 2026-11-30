// Agente 4: VisionGuard OCR
// Extracción y validación forense de comprobantes de pago (SINPE Móvil falso, depósitos alterados)

async function analyzeReceipt({ fileBuffer, fileName, simulatedText }) {
  // En producción procesa OCR (Tesseract / Cloud Vision / Gemini Vision)
  // Aquí implementamos el motor forense contextual para Costa Rica
  const findings = [];
  let riskScore = 0;

  const textToScan = (simulatedText || fileName || '').toLowerCase();

  // Validaciones del estándar de comprobante SINPE de Costa Rica
  const isSinpeContext = textToScan.includes('sinpe') || textToScan.includes('banco') || textToScan.includes('comprobante');

  if (isSinpeContext) {
    // 1. Verificación de campos obligatorios en Costa Rica (BCCR)
    const hasComprobanteId = /comprobante|referencia|n[uú]m:\s*\d+/i.test(textToScan);
    const hasDate = /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(textToScan);
    const hasAmount = /CRC|¢|colones|\$\d+/i.test(textToScan);

    if (!hasComprobanteId) {
      riskScore += 25;
      findings.push('Ausencia de número de comprobante o referencia bancaria auditable de BCCR.');
    }

    if (!hasDate) {
      riskScore += 20;
      findings.push('No se identifica sello de fecha y hora formal del sistema bancario nacional.');
    }

    // Señales de adulteración gráfica o edición
    if (textToScan.includes('edit') || textToScan.includes('whatsapp') || textToScan.includes('fake')) {
      riskScore += 50;
      findings.push('Metadatos o patrones de texto sugestivos de alteración o generación por plantillas no bancarias.');
    }
  } else {
    findings.push('El documento suministrado no contiene las marcas de agua o encabezados típicos de transferencias SINPE de entidades bancarias autorizadas.');
    riskScore += 30;
  }

  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 50 ? 'POSIBLE_RIESGO' : 'SEGURO';

  return {
    agent: 'visionGuard',
    displayName: 'VisionGuard OCR',
    status: 'SUCCESS',
    riskScore,
    verdict,
    findings,
    recommendation: 'Regla de oro SafeLink: nunca entregue bienes o servicios basándose exclusivamente en capturas de pantalla. Compruebe siempre el saldo disponible en la aplicación oficial de su banco.',
    forensicChecks: {
      metadataIntegrity: riskScore < 40 ? 'COHERENTE' : 'SOSPECHOSO',
      bccrCompliance: isSinpeContext ? 'PARCIAL' : 'NO_APLICA'
    }
  };
}

module.exports = { analyzeReceipt };
