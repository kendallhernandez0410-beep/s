/**
 * SafeLink AI - Cliente OpenRouter API para los Agentes de Inteligencia Artificial
 * Permite consumir modelos LLM (Gemini, Claude, Llama, DeepSeek, etc.) vía OpenRouter
 * con sanitización previa de PII (Ley 8968) y fallback automático seguro.
 */

const { redactPII } = require('../utils/piiRedactor');

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'google/gemini-2.0-flash-001';

/**
 * Envía un prompt a OpenRouter y devuelve la respuesta en texto plano.
 */
async function askOpenRouter({ systemPrompt, userPrompt, temperature = 0.2, timeoutMs = 12000 }) {
  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const model = (process.env.OPENROUTER_MODEL || DEFAULT_MODEL).trim();

  if (!apiKey) {
    return {
      usedOpenRouter: false,
      model: null,
      reason: 'OPENROUTER_API_KEY no configurada en .env (usando motor heurístico local).'
    };
  }

  // Defensa en profundidad Ley 8968: asegurar que nunca se envíe PII sin redactar
  const safeUserPrompt = redactPII(userPrompt || '');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.CLIENT_URL || 'http://localhost:5173',
        'X-Title': 'SafeLink AI Costa Rica'
      },
      body: JSON.stringify({
        model,
        temperature,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: safeUserPrompt }
        ]
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return {
        usedOpenRouter: false,
        model,
        reason: `OpenRouter respondió HTTP ${response.status}: ${errorText.slice(0, 120)}`
      };
    }

    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content?.trim();

    if (!content) {
      return {
        usedOpenRouter: false,
        model,
        reason: 'OpenRouter devolvió una respuesta vacía.'
      };
    }

    return {
      usedOpenRouter: true,
      model: json.model || model,
      content
    };
  } catch (error) {
    return {
      usedOpenRouter: false,
      model,
      reason: `Error de red con OpenRouter: ${error.message}`
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Envía un prompt a OpenRouter solicitando respuesta estructurada JSON
 */
async function askOpenRouterJson({ systemPrompt, userPrompt, temperature = 0.1, timeoutMs = 12000 }) {
  const result = await askOpenRouter({
    systemPrompt: `${systemPrompt}\n\nIMPORTANTE: Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional ni bloques markdown.`,
    userPrompt,
    temperature,
    timeoutMs
  });

  if (!result.usedOpenRouter) {
    return result;
  }

  try {
    const cleaned = result.content
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    return {
      usedOpenRouter: true,
      model: result.model,
      parsed
    };
  } catch (parseErr) {
    return {
      usedOpenRouter: false,
      model: result.model,
      reason: `No se pudo parsear JSON de OpenRouter: ${parseErr.message}`
    };
  }
}

module.exports = {
  OPENROUTER_API_URL,
  DEFAULT_MODEL,
  askOpenRouter,
  askOpenRouterJson
};
