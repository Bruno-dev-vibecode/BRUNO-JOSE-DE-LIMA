import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  GraduationCap,
  Home,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthGateScreen } from './components/AuthGateScreen';
import { DashboardHome } from './components/DashboardHome';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamResultReview } from './components/ExamResultReview';
import { ExamRunner } from './components/ExamRunner';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PerformanceView } from './components/PerformanceView';
import { QuestionBankView } from './components/QuestionBankView';
import { RetaFinalSelectorModal } from './components/RetaFinalSelectorModal';
import { SimuladosView } from './components/SimuladosView';
import {
  buildMockExamQuestions,
  buildSprintExamQuestions,
  BUILTIN_QUESTIONS,
  EXAM_LEVELS,
  RETA_FINAL_SIMULADOS,
} from './data/pedagogy/questionBank';
import {
  DEFAULT_ADMIN_PASSCODE,
  DEFAULT_ADMIN_PASSCODE_HINT,
  sha256Hex,
} from './lib/crypto';
import { auth, googleProvider, isAdminEmail } from './lib/firebase';
import {
  ensureUserProfile,
  fetchCustomQuestions,
  fetchUserAttempts,
  getAdminSecuritySetting,
  redeemAccessCode,
  refreshUserProfile,
  saveAdminSecuritySetting,
  saveExamAttempt,
} from './services/firestoreService';
import {
  ActiveExamSession,
  AppView,
  CompletedExamResult,
  DifficultyLevel,
  ExamAttemptRecord,
  PedagogyQuestion,
  SprintExamConfig,
  TopicId,
  TopicPerf,
  UserProfile,
} from './types';

const ICON_IMG = '/src/assets/images/app_icon_efetiva_1796814310258.jpg';

function EfetivaJaApp() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [view, setView] = useState<AppView>('inicio');
  const [bankInitialTopic, setBankInitialTopic] = useState<TopicId | 'all'>('all');
  const [attempts, setAttempts] = useState<ExamAttemptRecord[]>([]);
  const [customQuestions, setCustomQuestions] = useState<PedagogyQuestion[]>([]);

  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(null);
  const [savingExam, setSavingExam] = useState(false);
  const [completedResult, setCompletedResult] = useState<CompletedExamResult | null>(null);
  const [adminUnlockedFromGate, setAdminUnlockedFromGate] = useState(false);
  const [sprintModalOpen, setSprintModalOpen] = useState(false);

  const allQuestions = useMemo(
    () => [...BUILTIN_QUESTIONS, ...customQuestions],
    [customQuestions],
  );

  const questionMap = useMemo(() => {
    const map = new Map<string, PedagogyQuestion>();
    for (const q of allQuestions) map.set(q.id, q);
    return map;
  }, [allQuestions]);

  const missedQuestionIds = useMemo(() => {
    const set = new Set<string>();
    for (const att of attempts) {
      for (const qId of att.wrongQuestionIds || []) {
        set.add(qId);
      }
    }
    return set;
  }, [attempts]);

  const loadApprovedUserData = useCallback(async (uid: string) => {
    const [attList, customQs] = await Promise.all([
      fetchUserAttempts(uid),
      fetchCustomQuestions(),
    ]);
    setAttempts(attList);
    setCustomQuestions(customQs);
  }, []);

  useEffect(() => {
    // Complete any pending iOS Safari / standalone PWA redirect sign-in
    getRedirectResult(auth).catch(() => {
      // Errors during redirect check are surfaced if user retries login
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthError(null);
      if (!user) {
        setProfile(null);
        setAttempts([]);
        setCustomQuestions([]);
        setActiveSession(null);
        setCompletedResult(null);
        setAuthReady(true);
        return;
      }

      try {
        const userProf = await ensureUserProfile(user);
        setProfile(userProf);
        if (
          userProf.accessStatus === 'approved' ||
          userProf.role === 'admin' ||
          isAdminEmail(userProf.email)
        ) {
          await loadApprovedUserData(userProf.uid);
        }
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? 'Não foi possível carregar seu perfil. Tente entrar novamente.'
            : 'Erro ao autenticar conta Google.',
        );
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [loadApprovedUserData]);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isPopupUnsupported =
        msg.includes('popup-blocked') ||
        msg.includes('operation-not-supported-in-this-environment');

      // On iPhone Safari / iPhone Home Screen standalone PWA, fall back to redirect when popups are blocked
      if (isPopupUnsupported && window.self === window.top) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          // Fall through to error message below
        }
      }

      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(
          'Não foi possível concluir o login com Google. No iPhone, abra pelo Safari e permita pop-ups ou tente novamente.',
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminQuickUnlock = async (passcode: string): Promise<string | null> => {
    if (!profile || !(profile.role === 'admin' || isAdminEmail(profile.email))) {
      return 'Acesso restrito ao administrador.';
    }
    try {
      const enteredHash = await sha256Hex(passcode);
      const existingSetting = await getAdminSecuritySetting();
      const expectedHash = existingSetting
        ? existingSetting.passwordHash
        : await sha256Hex(DEFAULT_ADMIN_PASSCODE);

      if (enteredHash !== expectedHash) {
        return 'Senha do administrador incorreta. Tente novamente.';
      }

      if (!existingSetting) {
        await saveAdminSecuritySetting(
          profile.uid,
          expectedHash,
          DEFAULT_ADMIN_PASSCODE_HINT,
        );
      }

      setAdminUnlockedFromGate(true);
      setView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return null;
    } catch {
      return 'Não foi possível validar a senha administrativa. Tente novamente.';
    }
  };

  const handleLogout = async () => {
    setAdminUnlockedFromGate(false);
    await signOut(auth);
    setView('inicio');
  };

  const handleCheckApproval = async () => {
    if (!fbUser) return;
    const updated = await refreshUserProfile(fbUser.uid);
    if (updated) {
      setProfile(updated);
      if (
        updated.accessStatus === 'approved' ||
        updated.role === 'admin' ||
        isAdminEmail(updated.email)
      ) {
        await loadApprovedUserData(updated.uid);
      }
    }
  };

  const handleRedeemCode = async (code: string): Promise<boolean> => {
    if (!fbUser) return false;
    const ok = await redeemAccessCode(fbUser.uid, code);
    if (ok) {
      const updated = await refreshUserProfile(fbUser.uid);
      if (updated) {
        setProfile(updated);
        await loadApprovedUserData(updated.uid);
      }
    }
    return ok;
  };

  const handleStartSimulado = (level: DifficultyLevel) => {
    const cfg = EXAM_LEVELS.find((l) => l.level === level) || EXAM_LEVELS[0];
    const selectedQs = buildMockExamQuestions(
      allQuestions,
      level,
      cfg.questionCount,
      missedQuestionIds,
    );
    setCompletedResult(null);
    setActiveSession({
      mode: 'simulado',
      level,
      title: `${cfg.title} · ${cfg.subtitle}`,
      passingPercent: cfg.passingPercent,
      suggestedMinutes: cfg.minutes,
      questions: selectedQs,
      answers: {},
      startedAtMs: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartSprintSimulado = (sprint: SprintExamConfig) => {
    const selectedQs = buildSprintExamQuestions(allQuestions, sprint.id);
    setCompletedResult(null);
    setActiveSession({
      mode: 'simulado',
      level: 0,
      title: `${sprint.title} · ${sprint.subtitle}`,
      passingPercent: sprint.passingPercent,
      suggestedMinutes: sprint.minutes,
      questions: selectedQs,
      answers: {},
      startedAtMs: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartCustomPractice = (title: string, questions: PedagogyQuestion[]) => {
    if (questions.length === 0) return;
    setCompletedResult(null);
    setActiveSession({
      mode: 'treino',
      level: 0,
      title,
      passingPercent: 70,
      suggestedMinutes: Math.max(10, Math.round(questions.length * 1.5)),
      questions,
      answers: {},
      startedAtMs: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePracticeTopic = (topic: TopicId) => {
    setBankInitialTopic(topic);
    setCompletedResult(null);
    setView('banco');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    setActiveSession((prev) =>
      prev ? { ...prev, answers: { ...prev.answers, [questionId]: optionIndex } } : null,
    );
  };

  const handleFinishExam = async (durationSeconds: number) => {
    if (!activeSession || !profile) return;
    setSavingExam(true);
    try {
      let correctCount = 0;
      let wrongCount = 0;
      const wrongQuestionIds: string[] = [];
      const wrongSelectedOptions: number[] = [];
      const topicSummary: Record<string, TopicPerf> = {};

      for (const q of activeSession.questions) {
        const chosen = activeSession.answers[q.id];
        const isCorrect = chosen === q.correctIndex;
        if (!topicSummary[q.topic]) {
          topicSummary[q.topic] = { c: 0, w: 0 };
        }
        if (isCorrect) {
          correctCount++;
          topicSummary[q.topic].c++;
        } else {
          wrongCount++;
          topicSummary[q.topic].w++;
          wrongQuestionIds.push(q.id);
          wrongSelectedOptions.push(chosen !== undefined ? chosen : -1);
        }
      }

      const totalQuestions = activeSession.questions.length;
      const percentage = totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;

      const savedAttempt = await saveExamAttempt(profile, {
        mode: activeSession.mode,
        level: activeSession.level,
        title: activeSession.title,
        totalQuestions,
        correctCount,
        wrongCount,
        percentage,
        durationSeconds,
        wrongQuestionIds,
        wrongSelectedOptions,
        topicSummary,
      });

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              totalAnswered: (prev.totalAnswered || 0) + totalQuestions,
              totalCorrect: (prev.totalCorrect || 0) + correctCount,
              totalWrong: (prev.totalWrong || 0) + wrongCount,
            }
          : null,
      );
      setAttempts((prev) => [savedAttempt, ...prev]);
      setCompletedResult({
        attempt: savedAttempt,
        questions: activeSession.questions,
        answers: activeSession.answers,
        passingPercent: activeSession.passingPercent,
      });
      setActiveSession(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSavingExam(false);
    }
  };

  const handleOpenAttemptReview = (attempt: ExamAttemptRecord) => {
    const wrongQs: PedagogyQuestion[] = [];
    const answersMap: Record<string, number> = {};

    (attempt.wrongQuestionIds || []).forEach((qId, idx) => {
      const q = questionMap.get(qId);
      if (q) {
        wrongQs.push(q);
        const sel = attempt.wrongSelectedOptions?.[idx];
        if (sel !== undefined && sel >= 0) {
          answersMap[q.id] = sel;
        }
      }
    });

    const cfg = EXAM_LEVELS.find((l) => l.level === attempt.level);
    const sprintCfg = RETA_FINAL_SIMULADOS.find((s) => attempt.title.startsWith(s.title));
    setCompletedResult({
      attempt,
      questions: wrongQs,
      answers: answersMap,
      passingPercent: cfg?.passingPercent ?? sprintCfg?.passingPercent ?? 70,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Loading state while Firebase Auth initializes
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 gap-3">
        <img
          src={ICON_IMG}
          alt="Logo Efetiva Já"
          referrerPolicy="no-referrer"
          className="w-12 h-12 rounded-xl object-cover"
        />
        <p className="font-display text-lg font-bold text-slate-900">Efetiva Já</p>
        <p className="text-xs text-slate-500">Carregando seu ambiente de estudos...</p>
      </div>
    );
  }

  // Gate 1: Not signed in with Google
  if (!fbUser || !profile) {
    return (
      <>
        <AuthGateScreen
          mode="login"
          authLoading={authLoading}
          authError={authError}
          onGoogleLogin={handleGoogleLogin}
          onLogout={handleLogout}
          onCheckApproval={handleCheckApproval}
          onRedeemCode={handleRedeemCode}
        />
        <OfflineIndicator />
      </>
    );
  }

  const isAdmin = profile.role === 'admin' || isAdminEmail(profile.email);

  // Gate 2: Signed in with Google, but pending or revoked access (non-admin)
  if (!isAdmin && profile.accessStatus !== 'approved') {
    return (
      <>
        <AuthGateScreen
          mode="waiting"
          profile={profile}
          authLoading={authLoading}
          authError={authError}
          onGoogleLogin={handleGoogleLogin}
          onLogout={handleLogout}
          onCheckApproval={handleCheckApproval}
          onRedeemCode={handleRedeemCode}
        />
        <OfflineIndicator />
      </>
    );
  }

  // Full-screen Active Exam Runner
  if (activeSession) {
    return (
      <>
        <ExamRunner
          session={activeSession}
          saving={savingExam}
          onSelectAnswer={handleSelectAnswer}
          onFinish={handleFinishExam}
          onCancel={() => setActiveSession(null)}
        />
        <OfflineIndicator />
      </>
    );
  }
  const navItems: Array<{ id: AppView; label: string; mobileLabel: string; icon: React.ReactNode }> =
    [
      { id: 'inicio', label: 'Início', mobileLabel: 'Início', icon: <Home className="w-5 h-5" /> },
      {
        id: 'simulados',
        label: 'Simulados',
        mobileLabel: 'Simulados',
        icon: <GraduationCap className="w-5 h-5" />,
      },
      {
        id: 'banco',
        label: '1.000 Questões',
        mobileLabel: 'Questões',
        icon: <BookOpen className="w-5 h-5" />,
      },
      {
        id: 'desempenho',
        label: 'Desempenho',
        mobileLabel: 'Desempenho',
        icon: <BarChart3 className="w-5 h-5" />,
      },
      ...(isAdmin
        ? [
            {
              id: 'admin' as AppView,
              label: 'Admin',
              mobileLabel: 'Admin',
              icon: <ShieldCheck className="w-5 h-5" />,
            },
          ]
        : []),
    ];

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] flex flex-col">
      {/* Desktop 3-Zone Top Bar Contract + Compact Mobile Top Bar with iPhone Safe Area */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setCompletedResult(null);
              setView('inicio');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <img
              src={ICON_IMG}
              alt="Efetiva Já"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover"
            />
            <span className="font-display text-lg md:text-xl font-bold tracking-tight text-slate-900">
              Efetiva Já
            </span>
          </button>

          {/* Zone 2: 4–5 Clean Single-Line Nav Links (Desktop) */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Navegação principal"
          >
            {navItems.map((item) => {
              const active = !completedResult && view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCompletedResult(null);
                    if (item.id === 'banco') setBankInitialTopic('all');
                    setView(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-[#0F4C5C] border-[#0F4C5C] font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {completedResult ? (
          <ExamResultReview
            result={completedResult}
            onRetryMissed={(wrongQs) =>
              handleStartCustomPractice(
                `Revisão de Erros · ${completedResult.attempt.title}`,
                wrongQs,
              )
            }
            onBackToSimulados={() => {
              setCompletedResult(null);
              setView('simulados');
            }}
            onGoToPerformance={() => {
              setCompletedResult(null);
              setView('desempenho');
            }}
          />
        ) : view === 'inicio' ? (
          <DashboardHome
            profile={profile}
            isAdmin={isAdmin}
            adminUnlocked={adminUnlockedFromGate}
            attempts={attempts}
            totalBankCount={allQuestions.length}
            onNavigate={(v) => {
              setView(v);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartSimulado={handleStartSimulado}
            onOpenRetaFinalModal={() => setSprintModalOpen(true)}
            onPracticeTopic={handlePracticeTopic}
            onAdminQuickUnlock={handleAdminQuickUnlock}
          />
        ) : view === 'simulados' ? (
          <SimuladosView
            attempts={attempts}
            onStartSimulado={handleStartSimulado}
            onOpenRetaFinalModal={() => setSprintModalOpen(true)}
            onOpenAttemptReview={handleOpenAttemptReview}
          />
        ) : view === 'banco' ? (
          <QuestionBankView
            key={bankInitialTopic}
            allQuestions={allQuestions}
            missedQuestionIds={missedQuestionIds}
            initialTopic={bankInitialTopic}
            onStartCustomPractice={handleStartCustomPractice}
          />
        ) : view === 'desempenho' ? (
          <PerformanceView
            profile={profile}
            attempts={attempts}
            onPracticeTopic={handlePracticeTopic}
            onOpenAttemptReview={handleOpenAttemptReview}
          />
        ) : view === 'admin' && isAdmin ? (
          <AdminPanelView
            adminProfile={profile}
            customQuestions={customQuestions}
            initialUnlocked={adminUnlockedFromGate}
            onRefreshCustomQuestions={async () => {
              const updated = await fetchCustomQuestions();
              setCustomQuestions(updated);
            }}
          />
        ) : null}
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 pb-safe"
        aria-label="Navegação inferior"
      >
        <div
          className={`grid items-center h-16 ${
            navItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {navItems.map((item) => {
            const active = !completedResult && view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCompletedResult(null);
                  if (item.id === 'banco') setBankInitialTopic('all');
                  setView(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#0F4C5C]' : 'text-slate-500'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <RetaFinalSelectorModal
        open={sprintModalOpen}
        attempts={attempts}
        onClose={() => setSprintModalOpen(false)}
        onSelectSprint={handleStartSprintSimulado}
        onOpenAttemptReview={handleOpenAttemptReview}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EfetivaJaApp />
    </ErrorBoundary>
  );
}
