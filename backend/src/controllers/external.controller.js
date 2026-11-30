const { consultarHaciendaCedula, obtenerTipoCambioBCCR } = require('../services/externalService');

/**
 * Endpoint para consultar la legitimidad fiscal de una persona o empresa en Ministerio de Hacienda
 */
async function getHaciendaTaxpayer(req, res) {
  try {
    const { cedula } = req.params;
    const result = await consultarHaciendaCedula(cedula);

    if (!result.success && !result.source) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error interno al consultar la API externa de Hacienda.',
      error: error.message
    });
  }
}

/**
 * Endpoint para obtener el tipo de cambio oficial del BCCR
 */
async function getBCCRExchangeRate(req, res) {
  try {
    const rate = await obtenerTipoCambioBCCR();
    res.json(rate);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al obtener el tipo de cambio del BCCR.',
      error: error.message
    });
  }
}

module.exports = {
  getHaciendaTaxpayer,
  getBCCRExchangeRate
};
