const express = require('express');
const router = express.Router();

const modules = [
  {
    id: 1,
    title: 'Fundamentos de Ciberdefensa Personal en Costa Rica',
    slug: 'fundamentos-ciberdefensa',
    description: 'Aprenda a reconocer las señales sutiles de engaño en los medios de pago y comunicación cotidianos.',
    lessonsCount: 1,
    completed: true
  },
  {
    id: 2,
    title: 'Blindaje contra Estafas en SINPE Móvil y Banca en Línea',
    slug: 'blindaje-sinpe-banca',
    description: 'Tácticas específicas para proteger sus finanzas en transacciones electrónicas y compras en línea.',
    lessonsCount: 1,
    completed: false
  }
];

const lessons = [
  {
    id: 1,
    moduleId: 1,
    title: 'Reconociendo el Phishing de Bancos Costarricenses',
    durationMinutes: 8,
    crCaseStudy: 'En 2024 se registraron cientos de reportes donde falsas notificaciones sobre la firma digital llevaron a víctimas a sitios clonados donde les solicitaron el código OTP.',
    interactiveQuiz: {
      question: '¿Qué debe hacer si recibe un correo urgente indicando que su cuenta bancaria será suspendida a menos que ingrese a un enlace?',
      options: [
        'Hacer clic rápido para evitar la suspensión',
        'Ingresar únicamente si el logotipo se ve auténtico',
        'Ignorar el enlace, abrir el navegador y entrar directamente a la página oficial del banco',
        'Responder al correo pidiendo más información'
      ],
      correctIndex: 2,
      explanation: 'Los ciberdelincuentes copian logos con exactitud. La forma segura siempre es navegar de manera independiente al sitio oficial o llamar al banco.'
    }
  },
  {
    id: 2,
    moduleId: 2,
    title: 'Seguridad Práctica en Ventas con SINPE Móvil',
    durationMinutes: 10,
    crCaseStudy: 'Emprendedores de San José y Heredia entregaron mercancía al recibir comprobantes adulterados de supuestas transferencias de ¢150,000 colones que nunca se acreditaron.',
    interactiveQuiz: {
      question: 'Un comprador le envía un comprobante SINPE con tipografía borrosa diciendo que ya depositó y tiene prisa por el producto. ¿Cuál es el procedimiento seguro?',
      options: [
        'Entregar el producto de inmediato',
        'Verificar primero en su propia app bancaria que los fondos estén efectivamente acreditados',
        'Pedirle que le tome una foto a su cédula y entregar',
        'Confiar si el comprobante tiene sello de agua digital'
      ],
      correctIndex: 1,
      explanation: 'Las capturas de pantalla son fáciles de falsificar con herramientas de edición. Solo la acreditación real en su cuenta confirma el pago.'
    }
  }
];

// GET /api/academy/modules
router.get('/modules', (req, res) => {
  res.json({
    success: true,
    data: modules
  });
});

// GET /api/academy/lessons/:id
router.get('/lessons/:id', (req, res) => {
  const lesson = lessons.find(l => l.id === Number(req.params.id));
  if (!lesson) {
    return res.status(404).json({ success: false, message: 'Lección no encontrada' });
  }
  res.json({
    success: true,
    data: lesson
  });
});

module.exports = router;
