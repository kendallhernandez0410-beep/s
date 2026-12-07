const { z } = require('zod');
const { AcademyModule, AcademyLesson, UserProgress } = require('../models');
const { store, isDbUnavailableError, nextId } = require('../services/demoStore');

const completeLessonSchema = z.object({
  score: z.number().min(0).max(100).optional()
});

/**
 * Obtener módulos y lecciones de la Academia desde MySQL (o Modo Demo)
 */
async function getModules(req, res) {
  try {
    try {
      const modules = await AcademyModule.findAll({
        where: { isPublished: true },
        include: [{
          model: AcademyLesson,
          as: 'lessons',
          attributes: ['id', 'title', 'contentHtml', 'durationMinutes', 'crCaseStudy', 'interactiveQuiz', 'orderIndex']
        }],
        order: [['orderIndex', 'ASC']]
      });

      const formatted = modules.map((m) => ({
        id: m.id,
        title: m.title,
        slug: m.slug,
        description: m.description,
        icon: m.icon,
        lessonsCount: m.lessons ? m.lessons.length : 0,
        lessons: m.lessons || []
      }));

      return res.json({ success: true, data: formatted });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const formatted = store.academyModules
        .filter((m) => m.isPublished)
        .map((m) => {
          const lessons = store.academyLessons.filter((l) => l.moduleId === m.id);
          return {
            id: m.id,
            title: m.title,
            slug: m.slug,
            description: m.description,
            icon: m.icon,
            lessonsCount: lessons.length,
            lessons
          };
        });

      return res.json({ success: true, data: formatted });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al cargar los módulos educativos.',
      error: error.message
    });
  }
}

/**
 * Obtener detalle de una lección específica desde MySQL (o Modo Demo)
 */
async function getLessonById(req, res) {
  try {
    const lessonId = Number(req.params.id);

    try {
      const lesson = await AcademyLesson.findByPk(lessonId);
      if (!lesson) {
        return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
      }

      return res.json({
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
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const lesson = store.academyLessons.find((l) => l.id === lessonId);
      if (!lesson) {
        return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
      }
      return res.json({ success: true, data: lesson });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar la lección.',
      error: error.message
    });
  }
}

/**
 * Consultar progreso de lecciones del usuario autenticado
 */
async function getUserProgress(req, res) {
  try {
    try {
      const rows = await UserProgress.findAll({ where: { userId: req.user.id } });
      return res.json({ success: true, data: rows });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      const rows = store.userProgress.filter((p) => p.userId === req.user.id);
      return res.json({ success: true, data: rows });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar progreso educativo.' });
  }
}

/**
 * Registrar finalización de lección y puntaje de quiz
 */
async function completeLesson(req, res) {
  try {
    const lessonId = Number(req.params.id);
    const score = typeof req.body?.score === 'number' ? req.body.score : 100;

    try {
      const lesson = await AcademyLesson.findByPk(lessonId);
      if (!lesson) {
        return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
      }

      const [progress, created] = await UserProgress.findOrCreate({
        where: { userId: req.user.id, lessonId },
        defaults: { completed: true, score, completedAt: new Date() }
      });

      if (!created) {
        progress.completed = true;
        progress.score = Math.max(progress.score || 0, score);
        progress.completedAt = new Date();
        await progress.save();
      }

      return res.json({ success: true, message: 'Progreso guardado en MySQL.', data: progress });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const lesson = store.academyLessons.find((l) => l.id === lessonId);
      if (!lesson) {
        return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
      }

      let existing = store.userProgress.find((p) => p.userId === req.user.id && p.lessonId === lessonId);
      if (!existing) {
        existing = {
          id: nextId(store.userProgress),
          userId: req.user.id,
          lessonId,
          completed: true,
          score,
          completedAt: new Date().toISOString()
        };
        store.userProgress.push(existing);
      } else {
        existing.completed = true;
        existing.score = Math.max(existing.score || 0, score);
        existing.completedAt = new Date().toISOString();
      }

      return res.json({ success: true, message: 'Progreso guardado (Modo Demo).', data: existing });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al guardar progreso educativo.' });
  }
}

module.exports = {
  completeLessonSchema,
  getModules,
  getLessonById,
  getUserProgress,
  completeLesson
};
