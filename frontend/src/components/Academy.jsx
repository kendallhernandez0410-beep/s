import React, { useState, useEffect } from 'react';
import { BookOpen, HelpCircle, CheckCircle2, Award } from 'lucide-react';

export default function Academy() {
  const [modules, setModules] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    fetch('/api/academy/modules')
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setModules(json.data);
      });

    fetch('/api/academy/lessons/1')
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setActiveLesson(json.data);
      });
  }, []);

  const handleSelectOption = (index) => {
    setSelectedOption(index);
    setShowAnswer(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      <div>
        <h1 className="text-3xl font-extrabold text-[#F8F5FF] tracking-tight">
          Academia SafeLink & <span className="text-[#D8B4FE]">SafeCoach</span>
        </h1>
        <p className="text-sm text-gray-400">
          Entrenamiento ciudadano interactivo contra la ingeniería social en Costa Rica.
        </p>
      </div>

      {/* Módulos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modules.map((mod) => (
          <div
            key={mod.id}
            className="p-5 rounded-2xl bg-[#111111] border border-[#222222] space-y-2 hover:border-[#A855F7]/40 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#D8B4FE]">MÓDULO {mod.id}</span>
              {mod.completed && (
                <span className="flex items-center gap-1 text-[11px] font-mono text-[#4EDEA3]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> COMPLETADO
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-[#F8F5FF]">{mod.title}</h3>
            <p className="text-xs text-gray-400 leading-relaxed">{mod.description}</p>
          </div>
        ))}
      </div>

      {/* Lección Activa & Simulación de Caso Real */}
      {activeLesson && (
        <div className="bg-[#111111] border border-[#222222] rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[#222222] pb-4">
            <div>
              <span className="text-xs font-mono text-[#A855F7]">SIMULACIÓN INTERACTIVA</span>
              <h2 className="text-xl font-bold text-[#F8F5FF]">{activeLesson.title}</h2>
            </div>
            <span className="text-xs font-mono text-gray-400">{activeLesson.durationMinutes} minutos</span>
          </div>

          {/* Caso Real de Costa Rica */}
          <div className="p-4 rounded-xl bg-[#000000] border border-[#222222]">
            <h4 className="text-xs font-mono font-bold text-[#D8B4FE] uppercase mb-1">
              Contexto Real de Costa Rica:
            </h4>
            <p className="text-xs text-gray-300 leading-relaxed">{activeLesson.crCaseStudy}</p>
          </div>

          {/* Quiz / Pregunta de Simulación */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#F8F5FF] flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#A855F7]" />
              {activeLesson.interactiveQuiz.question}
            </h3>

            <div className="space-y-2">
              {activeLesson.interactiveQuiz.options.map((opt, idx) => {
                const correctIdx = activeLesson.interactiveQuiz.correct_index ?? activeLesson.interactiveQuiz.correctIndex;
                const isCorrect = idx === correctIdx;
                let btnStyle = 'border-[#222222] bg-[#000000] hover:bg-[#1a1a1a] text-gray-300';
                if (showAnswer) {
                  if (isCorrect) {
                    btnStyle = 'border-[#4EDEA3] bg-[#4EDEA3]/10 text-[#4EDEA3]';
                  } else if (selectedOption === idx) {
                    btnStyle = 'border-[#FF9DAB] bg-[#FF9DAB]/10 text-[#FF9DAB]';
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={showAnswer}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm font-medium transition ${btnStyle}`}
                  >
                    <span className="font-mono mr-2">{String.fromCharCode(65 + idx)})</span>
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Explicación didáctica sin culpar a la víctima */}
            {showAnswer && (
              <div className="p-4 rounded-xl bg-[#222222]/80 border border-[#A855F7]/30 text-xs text-gray-200 space-y-1">
                <span className="font-bold text-[#D8B4FE] block">Explicación del Instructor:</span>
                <p>{activeLesson.interactiveQuiz.explanation}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
