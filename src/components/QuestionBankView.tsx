import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { TOPICS } from '../data/pedagogy/questionBank';
import { DifficultyLevel, PedagogyQuestion, TopicId } from '../types';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const PAGE_SIZE = 12;

interface QuestionBankViewProps {
  allQuestions: PedagogyQuestion[];
  missedQuestionIds: Set<string>;
  initialTopic?: TopicId | 'all';
  onStartCustomPractice: (title: string, questions: PedagogyQuestion[]) => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  allQuestions,
  missedQuestionIds,
  initialTopic = 'all',
  onStartCustomPractice,
}) => {
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>(initialTopic);
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 0>(0);
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Quick interactive answer state for browsing mode
  const [quickAnswers, setQuickAnswers] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return allQuestions.filter((q) => {
      if (topicFilter !== 'all' && q.topic !== topicFilter) return false;
      if (levelFilter !== 0 && q.level !== levelFilter) return false;
      if (onlyMissed && !missedQuestionIds.has(q.id)) return false;
      if (qLower) {
        const hay = `${q.id} ${q.statement} ${q.reference} ${q.topicLabel}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [allQuestions, topicFilter, levelFilter, onlyMissed, missedQuestionIds, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleQuestions = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const launchFilteredPractice = (size: number) => {
    const shuffled = [...filtered].sort(() => Math.random() - 0.5).slice(0, size);
    if (shuffled.length === 0) return;
    const topicName =
      topicFilter === 'all'
        ? 'Todos os Eixos'
        : TOPICS.find((t) => t.id === topicFilter)?.shortLabel || 'Pedagogia';
    const label = onlyMissed
      ? `Revisão de Questões Erradas (${shuffled.length} q.)`
      : `Treino · ${topicName}${levelFilter ? ` · Nível ${levelFilter}` : ''}`;
    onStartCustomPractice(label, shuffled);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F4C5C]">
            Banco Comentado · {allQuestions.length.toLocaleString('pt-BR')} questões ativas
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Banco de 1.000 Questões de Pedagogia
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filtre por eixo temático, nível ou questões erradas para responder com feedback
            imediato ou iniciar um treino cronometrado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => launchFilteredPractice(Math.min(15, filtered.length))}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] disabled:opacity-40 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            Treinar {Math.min(15, filtered.length)} filtradas
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por autor, lei, tema ou nº (ex.: Piaget, Art. 24, BNCC)..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              aria-label="Filtrar por eixo temático"
              value={topicFilter}
              onChange={(e) => {
                setTopicFilter(e.target.value as TopicId | 'all');
                setPage(1);
              }}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
            >
              <option value="all">Todos os 10 Eixos Temáticos</option>
              {TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por nível"
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(Number(e.target.value) as DifficultyLevel | 0);
                setPage(1);
              }}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
            >
              <option value={0}>Todos os 5 Níveis</option>
              <option value={1}>Nível 1 · Fundamentos</option>
              <option value={2}>Nível 2 · Consolidação</option>
              <option value={3}>Nível 3 · Intermediário</option>
              <option value={4}>Nível 4 · Avançado</option>
              <option value={5}>Nível 5 · Prova Completa</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOnlyMissed((v) => !v);
                setPage(1);
              }}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                onlyMissed
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Apenas questões que errei ({missedQuestionIds.size})
            </button>

            {(topicFilter !== 'all' || levelFilter !== 0 || onlyMissed || search) && (
              <button
                type="button"
                onClick={() => {
                  setTopicFilter('all');
                  setLevelFilter(0);
                  setOnlyMissed(false);
                  setSearch('');
                  setPage(1);
                }}
                className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Limpar filtros
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Exibindo {filtered.length.toLocaleString('pt-BR')}{' '}
            {filtered.length === 1 ? 'questão' : 'questões'}
          </p>
        </div>
      </div>

      {/* Question Cards */}
      {visibleQuestions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <p className="font-display text-lg font-bold text-slate-900">
            Nenhuma questão encontrada com esses filtros
          </p>
          <p className="text-sm text-slate-600">
            {onlyMissed
              ? 'Você ainda não possui erros registrados ou já acertou todas as questões desse filtro.'
              : 'Tente remover algum filtro ou buscar por outro termo pedagógico.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleQuestions.map((q) => {
            const chosen = quickAnswers[q.id];
            const answered = chosen !== undefined;
            const isCorrect = answered && chosen === q.correctIndex;

            return (
              <article
                key={q.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-slate-900">{q.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topicLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Nível {q.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.bancaStyle}</span>
                  </div>
                  {missedQuestionIds.has(q.id) && (
                    <span className="text-red-700 font-medium">Errou anteriormente</span>
                  )}
                </div>

                <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed">
                  {q.statement}
                </p>

                <div className="space-y-2">
                  {q.options.map((opt, idx) => {
                    const isSelected = chosen === idx;
                    const isRightOpt = idx === q.correctIndex;

                    let styleClass =
                      'border-slate-200 bg-white hover:border-[#0F4C5C] text-slate-800';
                    if (answered) {
                      if (isRightOpt) {
                        styleClass = 'border-emerald-600 bg-emerald-50/70 text-emerald-950';
                      } else if (isSelected && !isRightOpt) {
                        styleClass = 'border-red-500 bg-red-50/70 text-red-950';
                      } else {
                        styleClass = 'border-slate-200 bg-slate-50/50 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setQuickAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                        className={`w-full text-left min-h-[46px] px-4 py-3 rounded-xl border text-sm transition-colors flex items-start gap-3 ${styleClass}`}
                      >
                        <span className="font-mono font-semibold text-xs mt-0.5 shrink-0">
                          {LETTERS[idx]})
                        </span>
                        <span className="flex-1 leading-relaxed">{opt}</span>
                        {answered && isRightOpt && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                        {answered && isSelected && !isRightOpt && (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div
                    className={`rounded-xl p-4 border text-sm space-y-1.5 ${
                      isCorrect
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : 'bg-red-50/60 border-red-200 text-slate-900'
                    }`}
                  >
                    <p className="font-semibold flex items-center gap-1.5">
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span className="text-emerald-800">Resposta correta!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                          <span className="text-red-800">
                            Resposta incorreta — Gabarito: alternativa {LETTERS[q.correctIndex]}
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-slate-700 leading-relaxed">{q.feedback}</p>
                    <p className="text-xs text-slate-500 pt-1">Referência: {q.reference}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          <span className="text-xs font-mono text-slate-600 tabular-nums">
            Página {safePage} de {totalPages}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Próxima
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
