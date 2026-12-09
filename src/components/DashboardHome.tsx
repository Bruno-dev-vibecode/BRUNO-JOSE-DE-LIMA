import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { EXAM_LEVELS } from '../data/pedagogy/questionBank';
import {
  AppView,
  DifficultyLevel,
  ExamAttemptRecord,
  TopicId,
  UserProfile,
} from '../types';
import { PedagogicalImage } from './PedagogicalImage';
import { PerformanceBar } from './PerformanceBar';
import { PWAInstallButton } from './PWAInstallButton';

const HERO_IMG = '/src/assets/images/hero_pedagogia_estudo_1796814309897.jpg';
const CARD_LEG_IMG = '/src/assets/images/card_legislacao_bncc_1796814308576.jpg';
const CARD_TEO_IMG = '/src/assets/images/card_teorias_didatica_1796814309823.jpg';

interface DashboardHomeProps {
  profile: UserProfile;
  isAdmin: boolean;
  adminUnlocked: boolean;
  attempts: ExamAttemptRecord[];
  totalBankCount: number;
  onNavigate: (view: AppView) => void;
  onStartSimulado: (level: DifficultyLevel) => void;
  onOpenRetaFinalModal: () => void;
  onPracticeTopic: (topic: TopicId) => void;
  onAdminQuickUnlock: (passcode: string) => Promise<string | null>;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  profile,
  isAdmin,
  adminUnlocked,
  attempts,
  totalBankCount,
  onNavigate,
  onStartSimulado,
  onOpenRetaFinalModal,
  onPracticeTopic,
  onAdminQuickUnlock,
}) => {
  const [adminPass, setAdminPass] = useState('');
  const [adminUnlocking, setAdminUnlocking] = useState(false);
  const [adminUnlockError, setAdminUnlockError] = useState<string | null>(null);

  const firstName = profile.displayName.split(' ')[0] || 'Educador(a)';
  const totalAnswered = profile.totalAnswered || 0;
  const totalCorrect = profile.totalCorrect || 0;
  const totalWrong = profile.totalWrong || 0;
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 1000) / 10 : 0;

  const handleQuickAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPass.trim()) return;
    setAdminUnlocking(true);
    setAdminUnlockError(null);
    try {
      const err = await onAdminQuickUnlock(adminPass.trim());
      if (err) {
        setAdminUnlockError(err);
      } else {
        setAdminPass('');
      }
    } finally {
      setAdminUnlocking(false);
    }
  };

  // Suggest next level based on highest passed simulado
  const passedLevels = new Set(
    attempts
      .filter((a) => a.mode === 'simulado' && a.level >= 1)
      .filter((a) => {
        const cfg = EXAM_LEVELS.find((l) => l.level === a.level);
        return cfg ? a.percentage >= cfg.passingPercent : a.percentage >= 60;
      })
      .map((a) => a.level),
  );

  let nextLevel: DifficultyLevel = 1;
  for (let lv = 1; lv <= 5; lv++) {
    if (!passedLevels.has(lv)) {
      nextLevel = lv as DifficultyLevel;
      break;
    }
    nextLevel = 5;
  }

  return (
    <div className="space-y-8">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#0F4C5C]">
              Painel de Estudos · {isAdmin ? 'Administrador' : 'Estudante Liberado'}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold text-slate-900 leading-tight">
              Olá, {firstName}. Rumo à sua efetivação em Pedagogia.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Acompanhe sua taxa de acertos e erros em tempo real, avance pelos 5 níveis de
              simulados de prova e revise imediatamente cada questão errada com comentário legal e
              teórico.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartSimulado(nextLevel)}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              Iniciar Simulado Nível {nextLevel}
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenRetaFinalModal}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <CalendarClock className="w-4 h-4" />
              Simulados 10 Dias (70q)
            </button>

            <button
              type="button"
              onClick={() => onNavigate('banco')}
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Explorar {totalBankCount.toLocaleString('pt-BR')} Questões
            </button>

            <PWAInstallButton variant="subtle" />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-white min-h-[220px]">
          <PedagogicalImage
            src={HERO_IMG}
            alt="Cadernos de estudo de Pedagogia e livros clássicos da educação brasileira em mesa iluminada"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Admin-Only Quick Access Bar (strictly visible for the admin account) */}
      {isAdmin && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#0F4C5C]">
                Área Exclusiva do Administrador · {profile.email}
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Gerenciar liberações, chaves e questões do Efetiva Já
              </h2>
            </div>

            {adminUnlocked ? (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                Abrir Painel Admin
              </button>
            ) : (
              <form
                onSubmit={handleQuickAdminSubmit}
                className="w-full lg:w-auto lg:min-w-[360px] space-y-2"
              >
                <div className="flex items-stretch gap-2">
                  <div className="relative flex-1">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="dashboard-admin-pass"
                      type="password"
                      value={adminPass}
                      onChange={(e) => setAdminPass(e.target.value)}
                      placeholder="Senha do ADM"
                      autoComplete="current-password"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={adminUnlocking || !adminPass.trim()}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {adminUnlocking ? 'Validando...' : 'Admin'}
                  </button>
                </div>
                {adminUnlockError && (
                  <p className="text-xs text-red-700">{adminUnlockError}</p>
                )}
              </form>
            )}
          </div>
        </section>
      )}

      {/* Overall Performance Strip with Dual Acertos vs Erros Percentage Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Desempenho Geral · Acertos e Erros
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Consolidado automático de todos os seus simulados e treinos finalizados
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('desempenho')}
            className="text-sm font-medium text-[#0F4C5C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            Ver relatório por eixo
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <PerformanceBar
          correct={totalCorrect}
          wrong={totalWrong}
          label="Taxa acumulada de acertos vs. erros"
          subtitle={
            totalAnswered > 0
              ? `Você respondeu ${totalAnswered} questões até agora`
              : 'Finalize seu primeiro simulado ou treino para acompanhar sua evolução'
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Target className="w-3.5 h-3.5 text-[#0F4C5C]" />
              <span>Aproveitamento</span>
            </div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {accuracy.toFixed(1)}%
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <BookOpenCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Respondidas</span>
            </div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {totalAnswered}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <GraduationCap className="w-3.5 h-3.5 text-amber-600" />
              <span>Simulados Feitos</span>
            </div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {attempts.filter((a) => a.mode === 'simulado').length}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Layers className="w-3.5 h-3.5 text-slate-600" />
              <span>Banco Disponível</span>
            </div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {totalBankCount.toLocaleString('pt-BR')}
            </p>
          </div>
        </div>
      </section>

      {/* Pedagogical Tracks Showcase with Generated Illustrations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="aspect-[16/10] overflow-hidden bg-slate-100">
            <PedagogicalImage
              src={CARD_LEG_IMG}
              alt="Livros de Legislação Educacional, Diretrizes Curriculares e Planos de Estudo"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <p className="text-xs text-slate-500">LDB 9.394/96 · BNCC · ECA · PNE · FUNDEB</p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                Legislação Educacional e Diretrizes
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Domine os artigos mais cobrados nas provas municipais e estaduais com 300 questões
                atualizadas sobre LDB, BNCC, ECA e financiamento da educação.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onPracticeTopic('ldb')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A47] transition-colors whitespace-nowrap"
              >
                Treinar LDB
              </button>
              <button
                type="button"
                onClick={() => onPracticeTopic('bncc')}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Treinar BNCC
              </button>
              <button
                type="button"
                onClick={() => onPracticeTopic('eca_legislacao')}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Treinar ECA e CF/88
              </button>
            </div>
          </div>
        </article>

        <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="aspect-[16/10] overflow-hidden bg-slate-100">
            <PedagogicalImage
              src={CARD_TEO_IMG}
              alt="Ilustração pedagógica de professora e crianças em atividade inclusiva colaborativa em sala de aula"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <p className="text-xs text-slate-500">
                Piaget · Vygotsky · Paulo Freire · Avaliação · Inclusão
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                Teorias, Didática, Avaliação e Inclusão
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Aprofunde autores clássicos, avaliação mediadora, alfabetização e letramento,
                gestão democrática e Educação Inclusiva com 700 questões comentadas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onPracticeTopic('teorias_aprendizagem')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A47] transition-colors whitespace-nowrap"
              >
                Teorias
              </button>
              <button
                type="button"
                onClick={() => onPracticeTopic('avaliacao')}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Avaliação
              </button>
              <button
                type="button"
                onClick={() => onPracticeTopic('educacao_inclusiva')}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Inclusão e AEE
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* 5-Level Quick Roadmap */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Trilha dos 5 Níveis de Simulados
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Evolua gradualmente dos fundamentos até a prova completa de 60 questões
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('simulados')}
            className="text-sm font-medium text-[#0F4C5C] hover:underline whitespace-nowrap"
          >
            Ver todos
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {EXAM_LEVELS.map((lvl) => {
            const levelAttempts = attempts.filter(
              (a) => a.mode === 'simulado' && a.level === lvl.level,
            );
            const bestPct =
              levelAttempts.length > 0
                ? Math.max(...levelAttempts.map((a) => a.percentage))
                : null;
            const passed = bestPct !== null && bestPct >= lvl.passingPercent;

            return (
              <button
                key={lvl.level}
                type="button"
                onClick={() => onStartSimulado(lvl.level)}
                className="text-left bg-white border border-slate-200 hover:border-[#0F4C5C] rounded-2xl p-4 transition-colors flex flex-col justify-between gap-4 group"
              >
                <div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {lvl.questionCount} questões · {lvl.minutes} min
                  </p>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 group-hover:text-[#0F4C5C] transition-colors">
                    {lvl.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">{lvl.subtitle}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  {bestPct !== null ? (
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        passed ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      Melhor: {bestPct.toFixed(0)}%
                    </span>
                  ) : (
                    <span className="text-slate-400">Meta {lvl.passingPercent}%</span>
                  )}
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F4C5C] transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
