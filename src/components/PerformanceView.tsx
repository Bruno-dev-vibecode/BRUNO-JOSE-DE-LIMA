import React, { useMemo } from 'react';
import { ArrowRight, Calendar, FileCheck2 } from 'lucide-react';
import { EXAM_LEVELS, TOPICS } from '../data/pedagogy/questionBank';
import { ExamAttemptRecord, TopicId, TopicPerf, UserProfile } from '../types';
import { PerformanceBar } from './PerformanceBar';

interface PerformanceViewProps {
  profile: UserProfile;
  attempts: ExamAttemptRecord[];
  onPracticeTopic: (topic: TopicId) => void;
  onOpenAttemptReview: (attempt: ExamAttemptRecord) => void;
}

function formatAttemptDate(ts?: { seconds?: number; toDate?: () => Date } | null): string {
  if (!ts) return 'Recente';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : null;
  if (!date) return 'Recente';
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const PerformanceView: React.FC<PerformanceViewProps> = ({
  profile,
  attempts,
  onPracticeTopic,
  onOpenAttemptReview,
}) => {
  // Aggregate performance by topic across all saved attempts
  const topicTotals = useMemo(() => {
    const map: Record<TopicId, TopicPerf> = {
      ldb: { c: 0, w: 0 },
      bncc: { c: 0, w: 0 },
      eca_legislacao: { c: 0, w: 0 },
      teorias_aprendizagem: { c: 0, w: 0 },
      tendencias_freire: { c: 0, w: 0 },
      didatica_ppp: { c: 0, w: 0 },
      avaliacao: { c: 0, w: 0 },
      educacao_inclusiva: { c: 0, w: 0 },
      alfabetizacao_infantil: { c: 0, w: 0 },
      gestao_curriculo: { c: 0, w: 0 },
    };

    for (const att of attempts) {
      if (!att.topicSummary) continue;
      for (const [k, v] of Object.entries(att.topicSummary)) {
        if (k in map) {
          map[k as TopicId].c += v.c || 0;
          map[k as TopicId].w += v.w || 0;
        }
      }
    }
    return map;
  }, [attempts]);

  const sortedTopics = useMemo(() => {
    return [...TOPICS].sort((a, b) => {
      const sa = topicTotals[a.id];
      const sb = topicTotals[b.id];
      const ta = sa.c + sa.w;
      const tb = sb.c + sb.w;
      if (ta === 0 && tb === 0) return 0;
      if (ta === 0) return 1;
      if (tb === 0) return -1;
      return sa.c / ta - sb.c / tb; // Lowest accuracy first so weak spots stand out!
    });
  }, [topicTotals]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#0F4C5C]">
          Acompanhamento Pedagógico · Erros vs. Acertos
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Painel de Desempenho em Barra de Porcentagem
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Visualize sua evolução geral, por nível de simulado e por cada eixo da Pedagogia para
          focar exatamente nos conteúdos com maior taxa de erro.
        </p>
      </div>

      {/* Overall Acertos vs Erros Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Consolidado Geral</h2>
        <PerformanceBar
          correct={profile.totalCorrect || 0}
          wrong={profile.totalWrong || 0}
          label="Total acumulado de acertos e erros"
          subtitle={`${attempts.length} ${attempts.length === 1 ? 'atividade concluída' : 'atividades concluídas'}`}
        />
      </section>

      {/* Performance by 5 Exam Levels */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Desempenho por Nível de Simulado (1 a 5)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Percentual de acertos e erros acumulado em cada nível de prova
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {EXAM_LEVELS.map((lvl) => {
            const list = attempts.filter((a) => a.mode === 'simulado' && a.level === lvl.level);
            const c = list.reduce((acc, a) => acc + a.correctCount, 0);
            const w = list.reduce((acc, a) => acc + a.wrongCount, 0);
            return (
              <PerformanceBar
                key={lvl.level}
                correct={c}
                wrong={w}
                compact
                label={`${lvl.title} (${lvl.subtitle})`}
                subtitle={`${list.length} ${list.length === 1 ? 'simulado' : 'simulados'} · Meta ${lvl.passingPercent}%`}
              />
            );
          })}
        </div>
      </section>

      {/* Performance by 10 Pedagogy Topics */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Desempenho por Eixo da Pedagogia (Prioridade de Revisão)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Os eixos com menor taxa de acerto aparecem primeiro para orientar sua revisão
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {sortedTopics.map((topic) => {
            const st = topicTotals[topic.id];
            return (
              <div
                key={topic.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex-1 min-w-0">
                  <PerformanceBar
                    correct={st.c}
                    wrong={st.w}
                    compact
                    label={topic.label}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onPracticeTopic(topic.id)}
                  className="shrink-0 min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F4C5C] hover:bg-[#EBF4F6] transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  Treinar eixo
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* History of Attempts with Direct Feedback Review */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Histórico de Simulados e Revisão de Erros
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Clique em qualquer prova realizada para reler o feedback das questões que você errou
          </p>
        </div>

        {attempts.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Nenhum simulado concluído ainda. Finalize um simulado para ver seu histórico completo
            aqui.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {attempts.map((att) => (
              <div
                key={att.attemptId}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatAttemptDate(att.createdAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{att.mode === 'simulado' ? `Nível ${att.level}` : 'Treino Livre'}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">{att.title}</p>
                  <div className="max-w-md pt-1">
                    <PerformanceBar
                      correct={att.correctCount}
                      wrong={att.wrongCount}
                      compact
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAttemptReview(att)}
                  className="shrink-0 min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-[#0F4C5C] hover:text-[#0F4C5C] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <FileCheck2 className="w-4 h-4" />
                  Feedback ({att.wrongCount} {att.wrongCount === 1 ? 'erro' : 'erros'})
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
