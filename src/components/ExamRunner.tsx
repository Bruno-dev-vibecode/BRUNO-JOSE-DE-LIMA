import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid,
  X,
} from 'lucide-react';
import { ActiveExamSession } from '../types';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

interface ExamRunnerProps {
  session: ActiveExamSession;
  saving: boolean;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onFinish: (durationSeconds: number) => Promise<void>;
  onCancel: () => void;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  session,
  saving,
  onSelectAnswer,
  onFinish,
  onCancel,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showGrid, setShowGrid] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - session.startedAtMs) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session.startedAtMs]);

  const total = session.questions.length;
  const current = session.questions[currentIdx];
  const answeredCount = Object.keys(session.answers).length;
  const unansweredCount = total - answeredCount;
  const progressPct = Math.round((answeredCount / total) * 100);
  const selectedOpt = session.answers[current.id];

  const handleFinishRequest = () => {
    if (unansweredCount > 0) {
      setShowConfirm(true);
    } else {
      void onFinish(elapsedSeconds);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] flex flex-col">
      {/* Compact Sticky Exam Top Bar with iPhone Safe Area */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 pt-safe">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{session.title}</p>
            <p className="text-[11px] text-slate-500 font-mono tabular-nums">
              Respondidas: {answeredCount}/{total} ({progressPct}%)
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-mono font-medium text-slate-700 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#0F4C5C]" />
              {formatTime(elapsedSeconds)}
            </span>

            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap"
              aria-label="Abrir mapa de questões"
            >
              <Grid className="w-4 h-4" />
              <span className="hidden sm:inline">Mapa</span>
            </button>

            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center"
              aria-label="Sair do simulado"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="h-1 w-full bg-slate-100">
          <div
            className="h-full bg-[#0F4C5C] transition-all duration-200"
            style={{ width: `${((currentIdx + 1) / total) * 100}%` }}
          />
        </div>
      </header>

      {/* Main Question Stage */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-[#0F4C5C] tabular-nums">
                Questão {currentIdx + 1} de {total}
              </span>
              <span aria-hidden="true">·</span>
              <span>{current.topicLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Nível {current.level}</span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">{current.id}</span>
          </div>

          <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
            {current.statement}
          </p>

          <div className="space-y-3" role="radiogroup" aria-label="Alternativas da questão">
            {current.options.map((opt, idx) => {
              const isSelected = selectedOpt === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectAnswer(current.id, idx)}
                  className={`w-full text-left min-h-[54px] p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                    isSelected
                      ? 'border-[#0F4C5C] bg-[#EBF4F6]/65 text-slate-950 ring-1 ring-[#0F4C5C]'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 text-slate-800'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                      isSelected
                        ? 'bg-[#0F4C5C] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <span className="flex-1 text-sm sm:text-[15px] leading-relaxed">{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Ergonomic Navigation Bar (fits 375px iPhones cleanly with safe-area padding) */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 pb-safe">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="min-h-[44px] px-3 sm:px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            Anterior
          </button>

          <div className="flex items-center gap-2">
            {currentIdx < total - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                className="min-h-[44px] px-3.5 sm:px-5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A47] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                Próxima
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            ) : null}

            <button
              type="button"
              disabled={saving}
              onClick={handleFinishRequest}
              className={`min-h-[44px] px-3 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                currentIdx === total - 1
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'border border-emerald-700 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
              }`}
            >
              <Check className="w-4 h-4 shrink-0" />
              {saving ? (
                'Corrigindo...'
              ) : (
                <>
                  <span className="sm:hidden">Finalizar</span>
                  <span className="hidden sm:inline">Finalizar Prova</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Question Navigator Modal */}
      {showGrid && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGrid(false)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 p-6 pb-safe max-h-[85dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Mapa de Questões</h2>
                <p className="text-xs text-slate-500">
                  {answeredCount} respondidas · {unansweredCount} pendentes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGrid(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 overflow-y-auto grid grid-cols-5 sm:grid-cols-8 gap-2">
              {session.questions.map((q, idx) => {
                const isDone = session.answers[q.id] !== undefined;
                const isCur = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowGrid(false);
                    }}
                    className={`min-h-[42px] rounded-xl font-mono text-xs font-semibold transition-colors ${
                      isCur
                        ? 'bg-[#0F4C5C] text-white ring-2 ring-[#0F4C5C]/30'
                        : isDone
                          ? 'bg-emerald-50 border border-emerald-300 text-emerald-800'
                          : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Unanswered Finish Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Finalizar com questões em branco?
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Ainda restam <strong>{unansweredCount}</strong>{' '}
                  {unansweredCount === 1 ? 'questão sem resposta' : 'questões sem resposta'}.
                  Questões em branco serão contabilizadas como erro no resultado final.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Voltar à prova
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setShowConfirm(false);
                  void onFinish(elapsedSeconds);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47]"
              >
                {saving ? 'Salvando...' : 'Corrigir agora'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Sair sem finalizar a prova?
            </h2>
            <p className="text-sm text-slate-600">
              Se você sair agora, as respostas marcadas neste simulado não serão salvas no seu
              desempenho.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Continuar prova
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
              >
                Sair do simulado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
