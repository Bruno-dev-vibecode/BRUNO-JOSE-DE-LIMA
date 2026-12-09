import React, { useEffect } from 'react';
import { ArrowRight, CalendarClock, CheckCircle2, Clock, FileCheck2, X } from 'lucide-react';
import { RETA_FINAL_SIMULADOS } from '../data/pedagogy/questionBank';
import { ExamAttemptRecord, SprintExamConfig } from '../types';
import { PerformanceBar } from './PerformanceBar';

interface RetaFinalSelectorModalProps {
  open: boolean;
  attempts: ExamAttemptRecord[];
  onClose: () => void;
  onSelectSprint: (sprint: SprintExamConfig) => void;
  onOpenAttemptReview: (attempt: ExamAttemptRecord) => void;
}

export const RetaFinalSelectorModal: React.FC<RetaFinalSelectorModalProps> = ({
  open,
  attempts,
  onClose,
  onSelectSprint,
  onOpenAttemptReview,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sprintAttempts = attempts.filter(
    (a) => a.mode === 'simulado' && a.level === 0 && a.title.startsWith('Reta Final'),
  );
  const completedIds = new Set(
    RETA_FINAL_SIMULADOS.filter((s) =>
      sprintAttempts.some((a) => a.title.startsWith(s.title)),
    ).map((s) => s.id),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reta-final-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[90dvh] bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle indicator */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#0F4C5C] inline-flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5" />
              Cronograma de 10 dias antes da prova ·{' '}
              <span className="font-mono tabular-nums">{completedIds.size}/5</span> concluídos
            </p>
            <h2
              id="reta-final-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900"
            >
              Selecione um dos 5 Simulados de 70 Questões
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Cada simulado aborda todo o conteúdo programático (7 questões de cada um dos 10 eixos
              da Pedagogia) sem repetir questões entre as 5 provas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seleção de simulados"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable 5 Sprint Exams List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
          {RETA_FINAL_SIMULADOS.map((sprint) => {
            const matchingAttempts = sprintAttempts.filter((a) =>
              a.title.startsWith(sprint.title),
            );
            const bestAttempt =
              matchingAttempts.length > 0
                ? matchingAttempts.reduce((best, cur) =>
                    cur.percentage > best.percentage ? cur : best,
                  )
                : null;
            const totalC = matchingAttempts.reduce((sum, a) => sum + a.correctCount, 0);
            const totalW = matchingAttempts.reduce((sum, a) => sum + a.wrongCount, 0);
            const achieved =
              bestAttempt !== null && bestAttempt.percentage >= sprint.passingPercent;

            return (
              <div
                key={sprint.id}
                className="p-5 sm:px-6 hover:bg-slate-50/70 transition-colors space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#0F4C5C]">{sprint.dayLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {sprint.questionCount} questões
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {sprint.minutes} min
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Meta {sprint.passingPercent}%</span>
                      {achieved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Meta atingida
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {sprint.title} — {sprint.subtitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {sprint.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {bestAttempt && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAttemptReview(bestAttempt);
                        }}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <FileCheck2 className="w-4 h-4" />
                        Feedback
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectSprint(sprint);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A47] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      Iniciar Prova
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {totalC + totalW > 0 && (
                  <PerformanceBar
                    correct={totalC}
                    wrong={totalW}
                    compact
                    label={`Desempenho neste simulado (${matchingAttempts.length} ${
                      matchingAttempts.length === 1 ? 'tentativa' : 'tentativas'
                    })`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 pb-safe border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4 text-xs text-slate-600">
          <span>Cobertura integral: 7 questões × 10 eixos de Pedagogia = 70 questões por prova</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
