const { AcademyModule, AcademyLesson } = require('../models');

/**
 * Obtener módulos y lecciones de la Academia desde MySQL (Sequelize)
 */
async function getModules(req, res) {
  try {
    const modules = await AcademyModule.findAll({
      where: { isPublished: true },
      include: [{
        model: AcademyLesson,
        as: 'lessons',
        attributes: ['id', 'title', 'durationMinutes', 'crCaseStudy', 'interactiveQuiz', 'orderIndex']
      }],
      order: [['orderIndex', 'ASC']]
    });

    const formatted = modules.map(m => ({
      id: m.id,
      title: m.title,
      slug: m.slug,
      description: m.description,
      icon: m.icon,
      lessonsCount: m.lessons ? m.lessons.length : 0,
      lessons: m.lessons || []
    }));

    res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al cargar los módulos educativos desde MySQL.',
      error: error.message
    });
  }
}

/**
 * Obtener detalle de una lección específica desde MySQL
 */
async function getLessonById(req, res) {
  try {
    const lesson = await AcademyLesson.findByPk(Number(req.params.id));
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
    }

    res.json({
      success: true,
      data: {
        id: lesson.id,
        moduleId: lesson.moduleId,
        title: lesson.title,
        contentHtml: lesson.contentHtml,
        crCaseStudy: lesson.crCaseStudy,
        durationMinutes: lesson.durationMinutes,
        interactiveQuiz: lesson.interactiveQuiz
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar la lección.',
      error: error.message
    });
  }
}

module.exports = {
  getModules,
  getLessonById
};
