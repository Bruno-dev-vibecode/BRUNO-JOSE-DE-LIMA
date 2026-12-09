import React from 'react';
import { ArrowRight, CalendarClock, CheckCircle2, Clock, FileCheck2 } from 'lucide-react';
import { EXAM_LEVELS } from '../data/pedagogy/questionBank';
import { DifficultyLevel, ExamAttemptRecord } from '../types';
import { PedagogicalImage } from './PedagogicalImage';
import { PerformanceBar } from './PerformanceBar';

const BANNER_IMG = '/src/assets/images/banner_simulado_niveis_1796814308697.jpg';

interface SimuladosViewProps {
  attempts: ExamAttemptRecord[];
  onStartSimulado: (level: DifficultyLevel) => void;
  onOpenRetaFinalModal: () => void;
  onOpenAttemptReview: (attempt: ExamAttemptRecord) => void;
}

export const SimuladosView: React.FC<SimuladosViewProps> = ({
  attempts,
  onStartSimulado,
  onOpenRetaFinalModal,
  onOpenAttemptReview,
}) => {
  return (
    <div className="space-y-8">
      {/* Editorial Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#0F4C5C]">
            Progressão em 5 Níveis · Provas Balanceadas
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Simulados de Prova de Pedagogia
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
            Cada nível sorteia questões equilibradas entre os 10 eixos da Pedagogia e prioriza
            conteúdos novos ou questões que você errou anteriormente. Ao finalizar, receba
            imediatamente sua barra de desempenho e o feedback completo de cada erro.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenRetaFinalModal}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <CalendarClock className="w-4 h-4" />
              Reta Final 10 Dias (5 Simulados · 70q)
            </button>
          </div>
        </div>
        <div className="lg:col-span-5 min-h-[200px] bg-slate-100">
          <PedagogicalImage
            src={BANNER_IMG}
            alt="Ilustração pedagógica de progressão em degraus de conhecimento em biblioteca iluminada"
          />
        </div>
      </section>

      {/* 5 Exam Levels List */}
      <section className="space-y-4">
        {EXAM_LEVELS.map((cfg) => {
          const levelAttempts = attempts.filter(
            (a) => a.mode === 'simulado' && a.level === cfg.level,
          );
          const totalC = levelAttempts.reduce((acc, a) => acc + a.correctCount, 0);
          const totalW = levelAttempts.reduce((acc, a) => acc + a.wrongCount, 0);
          const bestAttempt =
            levelAttempts.length > 0
              ? levelAttempts.reduce((best, cur) => (cur.percentage > best.percentage ? cur : best))
              : null;
          const achieved = bestAttempt !== null && bestAttempt.percentage >= cfg.passingPercent;

          return (
            <div
              key={cfg.level}
              className="bg-white border border-slate-200 rounded-2xl p-6 transition-colors hover:border-slate-300"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#0F4C5C] tabular-nums">
                      {cfg.questionCount} questões
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {cfg.minutes} min sugeridos
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Meta de aprovação: {cfg.passingPercent}%</span>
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

                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {cfg.title} — {cfg.subtitle}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{cfg.description}</p>
                  <p className="text-xs text-slate-500">Foco cognitivo: {cfg.focusLabel}</p>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  {totalC + totalW > 0 ? (
                    <PerformanceBar
                      correct={totalC}
                      wrong={totalW}
                      compact
                      label={`Histórico no Nível ${cfg.level} (${levelAttempts.length} ${
                        levelAttempts.length === 1 ? 'prova' : 'provas'
                      })`}
                    />
                  ) : (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600">
                      Nenhum simulado concluído neste nível ainda. Complete uma prova para ver sua
                      barra de acertos e erros aqui.
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onStartSimulado(cfg.level)}
                      className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      Iniciar Simulado Nível {cfg.level}
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {bestAttempt && (
                      <button
                        type="button"
                        onClick={() => onOpenAttemptReview(bestAttempt)}
                        className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <FileCheck2 className="w-4 h-4" />
                        Último Feedback
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
