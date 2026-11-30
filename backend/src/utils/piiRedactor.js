// Utilidad de Redacción de Información de Identificación Personal (PII)
// Cumple con la Ley 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales (Costa Rica)

function redactPII(text) {
  if (!text || typeof text !== 'string') return text;

  let redacted = text;

  // 1. Números de Cédula Costarricense (Formato 1-XXXX-XXXX o 9 dígitos)
  redacted = redacted.replace(/\b([1-9])[- ]?(\d{4})[- ]?(\d{4})\b/g, '$1-****-****');

  // 2. Tarjetas de Crédito / Débito (13 a 19 dígitos continuos o separados)
  redacted = redacted.replace(/\b(?:\d{4}[ -]?){3}\d{4}\b/g, '****-****-****-****');

  // 3. Códigos CVV / CVC (3 o 4 dígitos tras palabras clave)
  redacted = redacted.replace(/(?:cvv|cvc|seguridad)[:= ]*(\d{3,4})\b/gi, 'CVV:***');

  // 4. Códigos de Verificación / OTP / Token bancario
  redacted = redacted.replace(/(?:token|otp|c[oó]digo|clave din[aá]mica)[:= ]*(\d{4,8})\b/gi, 'TOKEN:[REDACTADO]');

  // 5. Correos Electrónicos
  redacted = redacted.replace(/([a-zA-Z0-9_\.\+-]+)@([a-zA-Z0-9-]+\.[a-zA-Z0-9-\.]+)/g, (match, p1, p2) => {
    const masked = p1.length > 2 ? p1.slice(0, 2) + '***' : '***';
    return `${masked}@${p2}`;
  });

  // 6. Números de Teléfono Costa Rica (8 dígitos, empezando por 2, 4, 6, 7 u 8)
  redacted = redacted.replace(/\b(?:\+?506[- ]?)?([24678]\d{3})[- ]?(\d{4})\b/g, '+506 $1-****');

  return redacted;
}

module.exports = { redactPII };
