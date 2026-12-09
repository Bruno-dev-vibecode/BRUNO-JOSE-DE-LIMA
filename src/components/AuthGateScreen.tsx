import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Copy,
  GraduationCap,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { BUILTIN_QUESTIONS, EXAM_LEVELS, TOPIC_LABEL_MAP, TOPICS } from '../data/pedagogy/questionBank';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { UserProfile } from '../types';
import { PedagogicalImage } from './PedagogicalImage';
import { PerformanceBar } from './PerformanceBar';
import { PWAInstallButton } from './PWAInstallButton';

const HERO_IMG = '/src/assets/images/hero_pedagogia_estudo_1796814309897.jpg';
const ICON_IMG = '/src/assets/images/app_icon_efetiva_1796814310258.jpg';
const SIMULADO_IMG = '/src/assets/images/banner_simulado_niveis_1796814308697.jpg';
const LEGIS_IMG = '/src/assets/images/card_legislacao_bncc_1796814308576.jpg';
const TEORIAS_IMG = '/src/assets/images/card_teorias_didatica_1796814309823.jpg';

type DemoTab = 'questao' | 'simulados' | 'desempenho';

const DEMO_PERFORMANCE_SAMPLE = [
  { label: 'LDB — Lei nº 9.394/1996', correct: 17, wrong: 3 },
  { label: 'BNCC — Base Nacional Comum', correct: 15, wrong: 5 },
  { label: 'Teorias da Aprendizagem', correct: 14, wrong: 6 },
  { label: 'Avaliação da Aprendizagem', correct: 16, wrong: 4 },
];

interface AuthGateScreenProps {
  mode: 'login' | 'waiting';
  profile?: UserProfile | null;
  authLoading: boolean;
  authError: string | null;
  onGoogleLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  onCheckApproval: () => Promise<void>;
  onRedeemCode: (code: string) => Promise<boolean>;
}

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  mode,
  profile,
  authLoading,
  authError,
  onGoogleLogin,
  onLogout,
  onCheckApproval,
  onRedeemCode,
}) => {
  const [releaseCode, setReleaseCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [checking, setChecking] = useState(false);
  const [codeMessage, setCodeMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(
    null,
  );

  // Basic interactive demo state on the login screen
  const [demoTab, setDemoTab] = useState<DemoTab>('questao');
  const [demoQIndex, setDemoQIndex] = useState(0);
  const [demoSelectedOption, setDemoSelectedOption] = useState<number | null>(null);
  const [loginPromptNotice, setLoginPromptNotice] = useState<string | null>(null);
  const [copiedSafariUrl, setCopiedSafariUrl] = useState(false);

  const { isIOSInAppBrowser } = usePWAInstall();

  const handleCopySafariLink = async () => {
    const shareUrl = window.location.origin.replace('://ais-dev-', '://ais-pre-');
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedSafariUrl(true);
      window.setTimeout(() => setCopiedSafariUrl(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedSafariUrl(true);
      window.setTimeout(() => setCopiedSafariUrl(false), 2500);
    }
  };

  const loginCardRef = useRef<HTMLDivElement | null>(null);

  // Pick 3 real sample questions from different topics for the basic demo
  const sampleQuestions = useMemo(() => {
    const picked = [
      BUILTIN_QUESTIONS.find((q) => q.topic === 'ldb' && q.level === 1),
      BUILTIN_QUESTIONS.find((q) => q.topic === 'bncc' && q.level === 1),
      BUILTIN_QUESTIONS.find((q) => q.topic === 'teorias_aprendizagem' && q.level === 1),
    ].filter((q): q is NonNullable<typeof q> => Boolean(q));
    return picked.length > 0 ? picked : BUILTIN_QUESTIONS.slice(0, 3);
  }, []);

  const currentSample = sampleQuestions[demoQIndex] || sampleQuestions[0];

  const scrollToLogin = (notice?: string) => {
    if (notice) {
      setLoginPromptNotice(notice);
    }
    loginCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseCode.trim()) return;
    setRedeeming(true);
    setCodeMessage(null);
    const ok = await onRedeemCode(releaseCode);
    setRedeeming(false);
    if (!ok) {
      setCodeMessage({
        type: 'error',
        text: 'Chave inválida, desativada ou acesso revogado pelo administrador. Verifique com o ADM do Efetiva Já.',
      });
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    setCodeMessage(null);
    await onCheckApproval();
    setChecking(false);
    setCodeMessage({
      type: 'info',
      text: 'Status atualizado. Caso ainda esteja pendente, solicite a liberação ao administrador.',
    });
  };

  const handleNextSample = () => {
    setDemoSelectedOption(null);
    setDemoQIndex((prev) => (prev + 1) % sampleQuestions.length);
  };

  // Waiting / Pending Approval Screen
  if (mode === 'waiting' && profile) {
    const isRevoked = profile.accessStatus === 'revoked';

    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] flex flex-col justify-center py-10 px-4 sm:px-6 pt-safe pb-safe">
        <div className="w-full max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="h-40 relative">
            <PedagogicalImage
              src={HERO_IMG}
              alt="Ambiente acolhedor de estudos para concurso de Pedagogia"
              fallbackTitle="Efetiva Já"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent flex items-end p-6">
              <div className="flex items-center gap-3">
                <img
                  src={ICON_IMG}
                  alt="Emblema Efetiva Já"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl border border-white/25 object-cover"
                />
                <div className="text-white">
                  <h1 className="font-display text-xl font-bold leading-tight">Efetiva Já</h1>
                  <p className="text-xs text-slate-200">Concurso Público de Pedagogia</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  isRevoked ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'
                }`}
              >
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {isRevoked ? 'Acesso temporariamente suspenso' : 'Acesso aguardando liberação'}
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  {isRevoked
                    ? 'O administrador suspendeu o acesso desta conta Google. Entre em contato com o administrador do Efetiva Já para reativação.'
                    : 'Sua conta Google foi registrada com sucesso. Para liberar as 1.000 questões e os 5 níveis de simulados, aguarde a aprovação do administrador ou insira a senha de liberação.'}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Conta Google conectada</p>
                <p className="text-sm font-semibold text-slate-900 truncate">{profile.displayName}</p>
                <p className="text-xs text-slate-600 truncate">{profile.email}</p>
              </div>
              <span className="text-xs font-medium text-amber-800 whitespace-nowrap">
                {isRevoked ? 'Bloqueado' : 'Pendente'}
              </span>
            </div>

            {!isRevoked && (
              <form onSubmit={handleRedeem} className="space-y-3">
                <label
                  htmlFor="release-code"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Possui a senha de liberação fornecida pelo ADM?
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="release-code"
                      type="text"
                      value={releaseCode}
                      onChange={(e) => setReleaseCode(e.target.value.toUpperCase())}
                      placeholder="Digite a chave (ex.: TURMA2026)"
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-mono placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={redeeming || !releaseCode.trim()}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-medium hover:bg-[#0B3A47] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    {redeeming ? 'Validando...' : 'Liberar Acesso'}
                  </button>
                </div>
              </form>
            )}

            {codeMessage && (
              <p
                className={`text-sm rounded-xl p-3.5 border ${
                  codeMessage.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {codeMessage.text}
              </p>
            )}

            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={checking}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                {checking ? 'Verificando...' : 'Verificar liberação'}
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                Trocar conta Google
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Primary Login Screen + Basic Interactive App Demonstration
  const optionLetters = ['A', 'B', 'C', 'D'];

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] flex flex-col">
      {/* 3-Zone Top Bar Contract with iPhone Safe Area */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-200 bg-white/95 backdrop-blur pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#entrar"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src={ICON_IMG}
              alt="Logo Efetiva Já"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover"
            />
            <span className="font-display text-xl font-bold tracking-tight text-slate-900">
              Efetiva Já
            </span>
          </a>

          {/* Zone 2: Concise Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Seções da tela inicial"
          >
            <a
              href="#entrar"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Entrar
            </a>
            <a
              href="#demonstracao"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Demonstração
            </a>
            <a
              href="#conteudos"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Eixos de Pedagogia
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton variant="subtle" />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {isIOSInAppBrowser && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-3">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-950">
              <p className="leading-relaxed">
                <strong>No iPhone:</strong> para entrar com sua conta Google e instalar o Efetiva Já
                na Tela de Início, toque no ícone do <strong>Safari</strong> (canto inferior) ou
                copie o link e abra no Safari.
              </p>
              <button
                type="button"
                onClick={handleCopySafariLink}
                className="self-start sm:self-auto min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:bg-amber-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedSafariUrl ? 'Link copiado!' : 'Copiar link p/ Safari'}
              </button>
            </div>
          </div>
        )}

        {/* Section 1: Login Gate Hero */}
        <section id="entrar" className="py-10 sm:py-14 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Login Card */}
            <div ref={loginCardRef} className="lg:col-span-6 flex flex-col justify-center">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#0F4C5C]">
                    Aplicativo de Estudos · Concurso de Pedagogia
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-[1.14] tracking-tight text-balance">
                    Faça login para usar o Efetiva Já.
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Entre com sua conta Google para liberar as 1.000 questões comentadas, os 5
                    níveis de simulados e o acompanhamento completo de acertos e erros.
                  </p>
                </div>

                {loginPromptNotice && (
                  <p className="text-xs sm:text-sm text-[#0F4C5C] bg-[#0F4C5C]/5 border border-[#0F4C5C]/20 rounded-xl px-4 py-3">
                    {loginPromptNotice}
                  </p>
                )}

                {/* Primary Google Login */}
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginPromptNotice(null);
                      onGoogleLogin();
                    }}
                    disabled={authLoading}
                    className="w-full min-h-[50px] px-6 py-3 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] active:scale-[0.99] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-3 whitespace-nowrap"
                  >
                    <svg className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    {authLoading ? 'Conectando com Google...' : 'Entrar com conta Google'}
                  </button>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    Acesso exclusivo para alunos liberados pelo administrador ou com chave de
                    ativação.
                  </p>
                </div>

                {authError && (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                    {authError}
                  </p>
                )}

                <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Quer ver como funciona antes de entrar?</span>
                  <a
                    href="#demonstracao"
                    className="font-semibold text-[#0F4C5C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    Ver prévia
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column: Full-height Pedagogical Visual */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-white flex-1 min-h-[300px] lg:min-h-[480px]">
                <PedagogicalImage
                  src={HERO_IMG}
                  alt="Ambiente de estudos de Pedagogia com cadernos, livros da LDB e BNCC"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                  <p className="text-xs font-medium text-amber-200 mb-2">
                    O que é liberado após o login
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-bold leading-snug max-w-md text-balance">
                    Estudo organizado por nível de dificuldade com revisão detalhada dos erros.
                  </p>
                  <div className="mt-5 pt-5 border-t border-white/20 grid grid-cols-3 gap-4">
                    <div>
                      <p className="font-mono text-2xl font-semibold tabular-nums">1.000</p>
                      <p className="text-xs text-slate-200 mt-0.5">Questões comentadas</p>
                    </div>
                    <div>
                      <p className="font-mono text-2xl font-semibold tabular-nums">5</p>
                      <p className="text-xs text-slate-200 mt-0.5">Níveis de simulados</p>
                    </div>
                    <div>
                      <p className="font-mono text-2xl font-semibold tabular-nums">10</p>
                      <p className="text-xs text-slate-200 mt-0.5">Eixos de Pedagogia</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Basic Interactive App Demonstration */}
        <section
          id="demonstracao"
          className="py-12 sm:py-16 px-4 sm:px-6 border-t border-slate-200 bg-white"
        >
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-[#0F4C5C]">
                  Prévia gratuita · Modo demonstração
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                  Veja o que você encontra dentro do aplicativo
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Explore esta demonstração básica das telas de questão, simulados e barra de
                  desempenho. O banco completo e o salvamento do progresso são liberados após o
                  login.
                </p>
              </div>

              {/* Interactive Segmented Tab Bar (375px iPhone-safe) */}
              <div
                className="grid grid-cols-3 md:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full md:w-auto"
                role="tablist"
                aria-label="Demonstração das funções do aplicativo"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={demoTab === 'questao'}
                  onClick={() => setDemoTab('questao')}
                  className={`min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    demoTab === 'questao'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">Questão</span>
                  <span className="hidden sm:inline">Questão Exemplo</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={demoTab === 'simulados'}
                  onClick={() => setDemoTab('simulados')}
                  className={`min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    demoTab === 'simulados'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  5 Níveis
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={demoTab === 'desempenho'}
                  onClick={() => setDemoTab('desempenho')}
                  className={`min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    demoTab === 'desempenho'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                  Desempenho
                </button>
              </div>
            </div>

            {/* Tab 1: Interactive Sample Question + Feedback */}
            {demoTab === 'questao' && currentSample && (
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0F4C5C]">
                      Amostra {demoQIndex + 1} de {sampleQuestions.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{TOPIC_LABEL_MAP[currentSample.topic]}</span>
                    <span aria-hidden="true">·</span>
                    <span>Nível {currentSample.level}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextSample}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    Testar outra amostra
                  </button>
                </div>

                <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed max-w-4xl">
                  {currentSample.statement}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {currentSample.options.map((opt, idx) => {
                    const answered = demoSelectedOption !== null;
                    const isPicked = demoSelectedOption === idx;
                    const isCorrect = idx === currentSample.correctIndex;

                    let stateStyle =
                      'border-slate-200 bg-white text-slate-800 hover:border-[#0F4C5C] hover:bg-slate-50';
                    if (answered) {
                      if (isCorrect) {
                        stateStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                      } else if (isPicked && !isCorrect) {
                        stateStyle = 'border-red-400 bg-red-50 text-red-950';
                      } else {
                        stateStyle = 'border-slate-200 bg-white/70 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setDemoSelectedOption(idx)}
                        className={`w-full min-h-[48px] text-left px-4 py-3 rounded-xl border transition-colors flex items-start gap-3 ${stateStyle}`}
                      >
                        <span className="font-mono text-xs font-semibold w-6 h-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                          {optionLetters[idx]}
                        </span>
                        <span className="text-sm leading-relaxed flex-1">{opt}</span>
                        {answered && isCorrect && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0 whitespace-nowrap mt-0.5">
                            <CheckCircle2 className="w-4 h-4" />
                            Correta
                          </span>
                        )}
                        {answered && isPicked && !isCorrect && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0 whitespace-nowrap mt-0.5">
                            <XCircle className="w-4 h-4" />
                            Sua resposta
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {demoSelectedOption !== null ? (
                  <div className="pt-5 border-t border-slate-200 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      {demoSelectedOption === currentSample.correctIndex ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Você acertou! Veja o feedback pedagógico da questão:
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-red-700">
                          <XCircle className="w-4 h-4" />
                          Resposta incorreta — confira o gabarito comentado:
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {currentSample.feedback}
                    </p>
                    <p className="text-xs text-slate-500">
                      Referência: {currentSample.reference}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Toque em uma alternativa acima para testar como funciona o feedback imediato de
                    erros e acertos.
                  </p>
                )}

                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      As outras 997 questões e a revisão personalizada de erros ficam disponíveis após
                      o login.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      scrollToLogin('Entre com sua conta Google para acessar todas as 1.000 questões.')
                    }
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A47] transition-colors whitespace-nowrap shrink-0"
                  >
                    Entrar para liberar tudo
                  </button>
                </div>
              </div>
            )}

            {/* Tab 2: 5 Progressive Mock Exam Levels Preview */}
            {demoTab === 'simulados' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-white flex flex-col">
                  <div className="h-52 relative">
                    <PedagogicalImage
                      src={SIMULADO_IMG}
                      alt="Ilustração pedagógica de progressão em 5 níveis de simulados"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent flex items-end p-5">
                      <p className="font-display text-lg font-bold text-white leading-snug">
                        Evolução gradual do básico até o nível de banca oficial.
                      </p>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Cada simulado conta com cronômetro, priorização de questões que você errou
                      antes e relatório completo ao finalizar a prova.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        scrollToLogin('Faça login com sua conta Google para iniciar os simulados.')
                      }
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A47] transition-colors whitespace-nowrap"
                    >
                      Fazer login para iniciar simulados
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden">
                  {EXAM_LEVELS.map((lvl) => (
                    <button
                      key={lvl.level}
                      type="button"
                      onClick={() =>
                        scrollToLogin(
                          `O ${lvl.title} é liberado após o login com conta Google autorizada.`,
                        )
                      }
                      className="w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 min-h-[64px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900 truncate">{lvl.title}</p>
                        <p className="text-xs text-slate-500">
                          {lvl.subtitle} · <span className="font-mono tabular-nums">{lvl.questionCount}</span> questões ·{' '}
                          <span className="font-mono tabular-nums">{lvl.minutes}</span> min · Meta{' '}
                          <span className="font-mono tabular-nums">{lvl.passingPercent}%</span>
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                        Login
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 3: Performance Bar Preview */}
            {demoTab === 'desempenho' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500">
                      Exemplo demonstrativo · Barra de porcentagem
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      Acompanhamento entre acertos e erros
                    </h3>
                  </div>

                  <PerformanceBar
                    correct={62}
                    wrong={18}
                    label="Desempenho geral de exemplo"
                    subtitle="Atualizado automaticamente após cada simulado"
                  />

                  <div className="pt-4 border-t border-slate-200 space-y-4">
                    {DEMO_PERFORMANCE_SAMPLE.map((item) => (
                      <PerformanceBar
                        key={item.label}
                        correct={item.correct}
                        wrong={item.wrong}
                        label={item.label}
                        compact
                      />
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="h-44 rounded-xl overflow-hidden border border-slate-200">
                      <PedagogicalImage
                        src={TEORIAS_IMG}
                        alt="Ilustração pedagógica de teorias e acompanhamento de aprendizagem"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      Diagnóstico claro para revisar o que mais cai
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Ao finalizar qualquer prova ou treino, o aplicativo separa exatamente as
                      questões que você errou com explicação pedagógica e referência legal.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      scrollToLogin('Entre com sua conta Google para acompanhar seu desempenho real.')
                    }
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A47] transition-colors whitespace-nowrap"
                  >
                    Entrar para salvar meu histórico
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Pedagogical Curriculum Overview */}
        <section
          id="conteudos"
          className="py-12 sm:py-16 px-4 sm:px-6 border-t border-slate-200 bg-[#F8FAFC]"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-white flex flex-col">
              <div className="h-56 relative">
                <PedagogicalImage
                  src={LEGIS_IMG}
                  alt="Ilustração pedagógica sobre legislação educacional brasileira e BNCC"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#0F4C5C]">Conteúdo programático</p>
                  <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-balance">
                    10 eixos completos de Pedagogia para concursos
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Todas as questões seguem o padrão cobrado em concursos municipais, estaduais e
                    federais para Professor e Pedagogo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => scrollToLogin()}
                  className="self-start min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  Voltar ao login
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200">
              {TOPICS.map((topic, index) => (
                <div
                  key={topic.id}
                  className="px-5 py-3.5 flex items-baseline justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      {topic.label}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{topic.description}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                    100 questões
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>Efetiva Já · Preparatório para Concursos de Pedagogia</p>
          <button
            type="button"
            onClick={() => scrollToLogin()}
            className="font-semibold text-[#0F4C5C] hover:underline whitespace-nowrap"
          >
            Ir para tela de login
          </button>
        </div>
      </footer>
    </div>
  );
};
