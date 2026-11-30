const express = require('express');
const router = express.Router();
const externalController = require('../controllers/external.controller');

// Consulta en vivo al Ministerio de Hacienda (Costa Rica)
router.get('/hacienda/:cedula', externalController.getHaciendaTaxpayer);

// Tipo de cambio oficial del BCCR (Costa Rica)
router.get('/bccr-exchange-rate', externalController.getBCCRExchangeRate);

module.exports = router;
