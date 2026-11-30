// Agente 7: SafeCoach Educativo
// Simulador y tutor interactivo de ingeniería social que explica las tácticas del atacante sin culpar a la víctima

async function getSimulationScenario({ category = 'SINPE_MOVIL', difficulty = 'MEDIA' }) {
  const scenarios = {
    SINPE_MOVIL: {
      title: 'El Comprobante con Prisa en Marketplace',
      context: 'Usted puso a la venta una bicicleta en Marketplace por ¢85,000 colones. Un comprador le contacta diciendo que mandará a un servicio de mensajería inmediatamente a recogerla y le envía un comprobante de SINPE Móvil.',
      options: [
        {
          id: 'A',
          text: 'Entregar la bicicleta al mensajero de inmediato porque el comprobante tiene el sello de su banco.',
          isSecure: false,
          feedback: 'Riesgo alto: Los estafadores usan plantillas prediseñadas en teléfonos para generar recibos falsos en cuestión de segundos.'
        },
        {
          id: 'B',
          text: 'Abrir su aplicación bancaria, verificar que los ¢85,000 estén en su saldo disponible y luego entregar el producto.',
          isSecure: true,
          feedback: '¡Excelente decisión! La verificación autónoma en su cuenta bancaria es el único método certero para confirmar una transacción.'
        },
        {
          id: 'C',
          text: 'Pedirle una foto de la cédula del comprador para asegurarse.',
          isSecure: false,
          feedback: 'Señales que requieren revisión: Generalmente los estafadores utilizan cédulas robadas o fotos de terceros encontradas en internet para fingir autenticidad.'
        }
      ],
      tacticAnalysis: 'El atacante utiliza la presión de tiempo ("el mensajero ya va en camino") para que usted omita la comprobación en su banco.'
    },
    PHISHING_BANCARIO: {
      title: 'La Llamada del "Centro de Fraudes"',
      context: 'Recibe una llamada de un número similar al de su banco. Le informan que hay un cargo fraudulento por $400 en un comercio en el extranjero y le solicitan el código de token que le acaba de llegar al teléfono para "bloquearlo".',
      options: [
        {
          id: 'A',
          text: 'Dictar el código rápidamente para evitar que le cobren los $400.',
          isSecure: false,
          feedback: 'Riesgo severo: Al dictar el token, usted le está autorizando al atacante el acceso o la transferencia que ellos mismos intentaban realizar.'
        },
        {
          id: 'B',
          text: 'Colgar inmediatamente, buscar el número oficial en su tarjeta bancaria y llamar usted mismo al banco.',
          isSecure: true,
          feedback: '¡Correcto! Los bancos nunca le pedirán códigos temporales para revertir cobros. Tomar la iniciativa y llamar usted anula cualquier suplantación (spoofing).'
        }
      ],
      tacticAnalysis: 'Uso del miedo y el susto financiero para inducir un estado de pánico que bloquea el pensamiento analítico.'
    }
  };

  const selected = scenarios[category] || scenarios.SINPE_MOVIL;
  return {
    agent: 'safeCoach',
    displayName: 'SafeCoach Educativo',
    scenario: selected,
    learningObjective: 'Desarrollar reflejos preventivos sin sensación de culpa ni vulnerabilidad.'
  };
}

module.exports = { getSimulationScenario };
