import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { TOPIC_LABEL_MAP } from '../data/pedagogy/questionBank';
import { CompletedExamResult, PedagogyQuestion, TopicId } from '../types';
import { PerformanceBar } from './PerformanceBar';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

interface ExamResultReviewProps {
  result: CompletedExamResult;
  onRetryMissed: (wrongQuestions: PedagogyQuestion[]) => void;
  onBackToSimulados: () => void;
  onGoToPerformance: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}min ${s}s` : `${s}s`;
}

export const ExamResultReview: React.FC<ExamResultReviewProps> = ({
  result,
  onRetryMissed,
  onBackToSimulados,
  onGoToPerformance,
}) => {
  const { attempt, questions, answers, passingPercent } = result;
  const [filterTab, setFilterTab] = useState<'erradas' | 'todas'>('erradas');

  const wrongQuestions = questions.filter((q) => answers[q.id] !== q.correctIndex);
  const displayedQuestions = filterTab === 'erradas' ? wrongQuestions : questions;
  const approved = attempt.percentage >= passingPercent;

  const topicEntries = Object.entries(attempt.topicSummary || {});

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToSimulados}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar aos simulados
        </button>

        <button
          type="button"
          onClick={onGoToPerformance}
          className="text-sm font-medium text-[#0F4C5C] hover:underline"
        >
          Ver evolução geral
        </button>
      </div>

      {/* Main Scorecard with Dual Acertos vs Erros Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{attempt.title}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(attempt.durationSeconds)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Meta: {passingPercent}%</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {approved
                ? 'Excelente resultado — meta de aprovação atingida!'
                : 'Simulado finalizado — revise seus erros para evoluir!'}
            </h1>
          </div>

          <div
            className={`shrink-0 rounded-2xl border px-5 py-3.5 text-center ${
              approved
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold">
              <Award className="w-4 h-4" />
              <span>{approved ? 'Aprovado na meta' : 'Em evolução'}</span>
            </div>
            <p className="font-mono text-3xl font-bold tabular-nums mt-0.5">
              {attempt.percentage.toFixed(1)}%
            </p>
          </div>
        </div>

        <PerformanceBar
          correct={attempt.correctCount}
          wrong={attempt.wrongCount}
          label="Resultado em barra de porcentagem (Acertos vs. Erros)"
        />

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryMissed(wrongQuestions)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Refazer apenas as {wrongQuestions.length} erradas
            </button>
          )}
          <button
            type="button"
            onClick={onBackToSimulados}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Escolher outro nível
          </button>
        </div>
      </section>

      {/* Topic Breakdown inside this Exam */}
      {topicEntries.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Desempenho por Eixo Temático nesta Prova
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Identifique imediatamente em quais áreas da Pedagogia houve maior taxa de erro
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
            {topicEntries.map(([topicKey, stats]) => (
              <PerformanceBar
                key={topicKey}
                correct={stats.c}
                wrong={stats.w}
                compact
                label={TOPIC_LABEL_MAP[topicKey as TopicId] || topicKey}
              />
            ))}
          </div>
        </section>
      )}

      {/* Detailed Wrong Answers Feedback Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Feedback Detalhado das Questões Respondidas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Analise sua marcação, o gabarito oficial e a fundamentação pedagógica de cada item
            </p>
          </div>

          {/* Interactive Segmented Filter Control */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setFilterTab('erradas')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filterTab === 'erradas'
                  ? 'bg-white text-red-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Apenas Erradas ({wrongQuestions.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('todas')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filterTab === 'todas'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todas ({questions.length})
            </button>
          </div>
        </div>

        {displayedQuestions.length === 0 ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <h3 className="font-display text-lg font-bold text-emerald-950">
              Gabaritou! Nenhum erro nesta prova.
            </h3>
            <p className="text-sm text-emerald-800">
              Você acertou todas as questões. Alterne para a aba "Todas" se quiser revisar os
              comentários pedagógicos.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedQuestions.map((q) => {
              const userChoice = answers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              const wasBlank = userChoice === undefined || userChoice < 0;

              return (
                <article
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">{q.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.topicLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>Nível {q.level}</span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isCorrect ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Acertou
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          {wasBlank ? 'Em branco (Incorreta)' : 'Respondida incorretamente'}
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed">
                    {q.statement}
                  </p>

                  {/* Explicit comparison: Student's Wrong Answer vs Official Correct Answer */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {!isCorrect && (
                      <div className="rounded-xl bg-red-50/75 border border-red-200 p-3.5 text-sm">
                        <p className="text-xs font-semibold text-red-800 flex items-center gap-1.5 mb-1">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          {wasBlank
                            ? 'Sua resposta: Nenhuma alternativa marcada'
                            : `Sua resposta: Alternativa ${LETTERS[userChoice]}`}
                        </p>
                        {!wasBlank && (
                          <p className="text-red-950 leading-relaxed">{q.options[userChoice]}</p>
                        )}
                      </div>
                    )}

                    <div className="rounded-xl bg-emerald-50/75 border border-emerald-200 p-3.5 text-sm">
                      <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Gabarito correto: Alternativa {LETTERS[q.correctIndex]}
                      </p>
                      <p className="text-emerald-950 leading-relaxed">
                        {q.options[q.correctIndex]}
                      </p>
                    </div>
                  </div>

                  {/* Pedagogical Feedback Box */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-[#0F4C5C] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      Feedback Pedagógico Fundamentado
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">{q.feedback}</p>
                    <p className="text-xs text-slate-500 pt-1">
                      Referência legal / bibliográfica: {q.reference}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
