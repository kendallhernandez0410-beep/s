const { consultarHaciendaCedula, obtenerTipoCambioBCCR } = require('../src/services/externalService');

describe('SafeLink AI - Pruebas de Integración con APIs Externas de Costa Rica', () => {

  test('Hacienda API: Debe rechazar cédulas con formato numérico inválido o incompleto', async () => {
    const resCorta = await consultarHaciendaCedula('123');
    expect(resCorta.success).toBe(false);
    expect(resCorta.message).toMatch(/inválida/i);

    const resVacia = await consultarHaciendaCedula('');
    expect(resVacia.success).toBe(false);
  });

  test('Hacienda API: Debe devolver estructura de contribuyente o mensaje de no registrado', async () => {
    // Cédula física de prueba estándar
    const res = await consultarHaciendaCedula('111111111');
    expect(res).toBeDefined();
    expect(res.source).toBe('MINISTERIO_HACIENDA_CR');
    expect(typeof res.registered === 'boolean' || res.registered === null).toBe(true);
  }, 10000);

  test('BCCR API: Debe consultar tipo de cambio oficial del dólar con compra y venta', async () => {
    const tipoCambio = await obtenerTipoCambioBCCR();

    expect(tipoCambio).toBeDefined();
    expect(tipoCambio.moneda).toBe('USD');
    expect(typeof tipoCambio.compra).toBe('number');
    expect(typeof tipoCambio.venta).toBe('number');
    expect(tipoCambio.compra).toBeGreaterThan(0);
    expect(tipoCambio.venta).toBeGreaterThan(tipoCambio.compra - 20); // Margen bancario coherente
    expect(tipoCambio.fecha).toBeDefined();
  });
});
