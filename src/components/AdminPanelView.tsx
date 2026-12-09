import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileUp,
  KeyRound,
  Lock,
  MailPlus,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import { TOPICS } from '../data/pedagogy/questionBank';
import {
  DEFAULT_ADMIN_PASSCODE,
  DEFAULT_ADMIN_PASSCODE_HINT,
  sha256Hex,
} from '../lib/crypto';
import { isAdminEmail } from '../lib/firebase';
import {
  addAuthorizedEmailAdmin,
  createAccessCodeAdmin,
  deleteAccessCodeAdmin,
  deleteAuthorizedEmailAdmin,
  deleteCustomQuestionAdmin,
  fetchAccessCodesAdmin,
  fetchAllUsersAdmin,
  fetchAuthorizedEmailsAdmin,
  getAdminSecuritySetting,
  importCustomQuestionsAdmin,
  saveAdminSecuritySetting,
  toggleAccessCodeAdmin,
  toggleAuthorizedEmailAdmin,
  updateUserAccessAdmin,
} from '../services/firestoreService';
import {
  AccessCodeRecord,
  AdminSecuritySetting,
  AuthorizedEmailRecord,
  DifficultyLevel,
  PedagogyQuestion,
  TopicId,
  UserProfile,
} from '../types';
import { PerformanceBar } from './PerformanceBar';

type AdminTab = 'alunos' | 'emails' | 'senhas' | 'arquivos';

interface AdminPanelViewProps {
  adminProfile: UserProfile;
  customQuestions: PedagogyQuestion[];
  initialUnlocked?: boolean;
  onRefreshCustomQuestions: () => Promise<void>;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  adminProfile,
  customQuestions,
  initialUnlocked = false,
  onRefreshCustomQuestions,
}) => {
  const isAuthorizedAdmin =
    adminProfile.role === 'admin' || isAdminEmail(adminProfile.email);

  // Secondary Admin Password Gate
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [securitySetting, setSecuritySetting] = useState<AdminSecuritySetting | null>(null);
  const [loadingSecurity, setLoadingSecurity] = useState(true);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState<string | null>(null);

  // Admin Data
  const [activeTab, setActiveTab] = useState<AdminTab>('alunos');
  const [loadingData, setLoadingData] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [authEmails, setAuthEmails] = useState<AuthorizedEmailRecord[]>([]);
  const [accessCodes, setAccessCodes] = useState<AccessCodeRecord[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Forms
  const [newEmail, setNewEmail] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCodeLabel, setNewCodeLabel] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [newAdminHint, setNewAdminHint] = useState('');

  // File Import / Single Question Form
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [singleTopic, setSingleTopic] = useState<TopicId>('ldb');
  const [singleLevel, setSingleLevel] = useState<DifficultyLevel>(1);
  const [singleStatement, setSingleStatement] = useState('');
  const [singleOpts, setSingleOpts] = useState(['', '', '', '']);
  const [singleCorrect, setSingleCorrect] = useState(0);
  const [singleFeedback, setSingleFeedback] = useState('');
  const [singleRef, setSingleRef] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const setting = await getAdminSecuritySetting();
        if (active) setSecuritySetting(setting);
        if (active && initialUnlocked) {
          await loadAllAdminData();
        }
      } finally {
        if (active) setLoadingSecurity(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUnlocked]);

  const loadAllAdminData = async () => {
    setLoadingData(true);
    try {
      const [u, e, c] = await Promise.all([
        fetchAllUsersAdmin(),
        fetchAuthorizedEmailsAdmin(),
        fetchAccessCodesAdmin(),
      ]);
      setUsers(u);
      setAuthEmails(e);
      setAccessCodes(c);
    } catch {
      setStatusMsg(
        'Não foi possível carregar os dados administrativos. Clique em "Atualizar lista" para tentar novamente.',
      );
    } finally {
      setLoadingData(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    const trimmed = passInput.trim();
    if (!trimmed) return;

    const hashed = await sha256Hex(trimmed);
    const expectedHash = securitySetting
      ? securitySetting.passwordHash
      : await sha256Hex(DEFAULT_ADMIN_PASSCODE);

    if (hashed === expectedHash) {
      // If first time, persist initial hashed config so it is registered in Firestore
      if (!securitySetting) {
        await saveAdminSecuritySetting(
          adminProfile.uid,
          expectedHash,
          DEFAULT_ADMIN_PASSCODE_HINT,
        );
        setSecuritySetting({
          passwordHash: expectedHash,
          hint: DEFAULT_ADMIN_PASSCODE_HINT,
          updatedBy: adminProfile.uid,
        });
      }
      setUnlocked(true);
      setPassInput('');
      await loadAllAdminData();
    } else {
      setPassError('Senha administrativa incorreta. Tente novamente.');
    }
  };

  const handleToggleUserStatus = async (u: UserProfile, next: 'approved' | 'revoked') => {
    await updateUserAccessAdmin(u.uid, next);
    setUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, accessStatus: next } : x)));
    setStatusMsg(
      next === 'approved'
        ? `Acesso liberado para ${u.email}.`
        : `Acesso suspenso para ${u.email}.`,
    );
  };

  const handleAddAuthorizedEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.includes('@')) return;
    const rec = await addAuthorizedEmailAdmin(adminProfile.uid, newEmail, newStudentName);
    setAuthEmails((prev) => [rec, ...prev.filter((x) => x.emailKey !== rec.emailKey)]);
    setNewEmail('');
    setNewStudentName('');
    setStatusMsg(`E-mail Google ${rec.email} pré-autorizado com sucesso.`);
  };

  const handleCreateAccessCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleaned.length < 4) {
      setStatusMsg('A chave de liberação deve ter pelo menos 4 caracteres (letras/números).');
      return;
    }
    const rec = await createAccessCodeAdmin(adminProfile.uid, cleaned, newCodeLabel);
    setAccessCodes((prev) => [rec, ...prev.filter((x) => x.code !== rec.code)]);
    setNewCode('');
    setNewCodeLabel('');
    setStatusMsg(`Chave de liberação "${rec.code}" criada e ativada.`);
  };

  const handleUpdateAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPass.trim().length < 6) {
      setStatusMsg('A nova senha do ADM deve ter no mínimo 6 caracteres.');
      return;
    }
    const hash = await sha256Hex(newAdminPass.trim());
    const hint = newAdminHint.trim() || 'Senha personalizada pelo administrador';
    await saveAdminSecuritySetting(adminProfile.uid, hash, hint);
    setSecuritySetting({ passwordHash: hash, hint, updatedBy: adminProfile.uid });
    setNewAdminPass('');
    setNewAdminHint('');
    setStatusMsg('Senha do Painel ADM atualizada com criptografia SHA-256.');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFeedback(null);

    try {
      const text = await file.text();
      let parsedItems: Array<{
        topic: TopicId;
        level: DifficultyLevel;
        statement: string;
        options: string[];
        correctIndex: number;
        feedback: string;
        reference: string;
      }> = [];

      if (file.name.toLowerCase().endsWith('.json')) {
        const json = JSON.parse(text);
        const arr = Array.isArray(json) ? json : json.questions || [];
        parsedItems = arr.map((item: Record<string, unknown>) => ({
          topic: ((item.topic as TopicId) || 'ldb') as TopicId,
          level: (Number(item.level) || 1) as DifficultyLevel,
          statement: String(item.statement || item.enunciado || ''),
          options: Array.isArray(item.options || item.alternativas)
            ? ((item.options || item.alternativas) as unknown[]).map(String)
            : [],
          correctIndex: Number(item.correctIndex ?? item.gabarito ?? 0),
          feedback: String(item.feedback || item.comentario || 'Consulte a referência da questão.'),
          reference: String(item.reference || item.referencia || file.name),
        }));
      } else {
        // Parse CSV/TXT separated by semicolon: enunciado;optA;optB;optC;optD;gabarito(0-3);feedback;referencia;eixo;nivel
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('#') && !l.toLowerCase().startsWith('enunciado;'));

        parsedItems = lines
          .map((line) => {
            const cols = line.split(';').map((c) => c.trim());
            if (cols.length < 6) return null;
            return {
              statement: cols[0],
              options: [cols[1], cols[2], cols[3], cols[4]].filter(Boolean),
              correctIndex: Math.max(0, Number(cols[5]) || 0),
              feedback: cols[6] || 'Questão importada de arquivo anexado.',
              reference: cols[7] || file.name,
              topic: ((cols[8] as TopicId) || 'ldb') as TopicId,
              level: (Number(cols[9]) || 1) as DifficultyLevel,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      const valid = parsedItems.filter((x) => x.statement.length >= 10 && x.options.length >= 2);
      if (valid.length === 0) {
        setImportFeedback(
          'Nenhuma questão válida encontrada no arquivo. Use JSON ou CSV com separador ponto-e-vírgula (;).',
        );
        return;
      }

      const count = await importCustomQuestionsAdmin(adminProfile.uid, valid);
      await onRefreshCustomQuestions();
      setImportFeedback(`${count} questões importadas com sucesso para o banco do Efetiva Já!`);
    } catch {
      setImportFeedback('Não foi possível ler o arquivo. Verifique o formato JSON ou CSV.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddSingleQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (singleStatement.trim().length < 10 || singleOpts.some((o) => !o.trim())) {
      setImportFeedback('Preencha o enunciado e as 4 alternativas antes de salvar.');
      return;
    }
    const count = await importCustomQuestionsAdmin(adminProfile.uid, [
      {
        topic: singleTopic,
        level: singleLevel,
        statement: singleStatement.trim(),
        options: singleOpts.map((o) => o.trim()),
        correctIndex: singleCorrect,
        feedback: singleFeedback.trim() || 'Consulte a referência pedagógica indicada.',
        reference: singleRef.trim() || 'Adicionada pelo Administrador',
      },
    ]);
    if (count > 0) {
      await onRefreshCustomQuestions();
      setSingleStatement('');
      setSingleOpts(['', '', '', '']);
      setSingleFeedback('');
      setSingleRef('');
      setImportFeedback('Questão adicionada ao banco com sucesso!');
    }
  };

  const downloadSampleJson = () => {
    const sample = [
      {
        topic: 'ldb',
        level: 1,
        statement:
          'De acordo com a LDB (Lei nº 9.394/1996), qual é a faixa etária da educação básica obrigatória e gratuita?',
        options: [
          'Dos 4 aos 17 anos de idade',
          'Dos 6 aos 14 anos de idade',
          'Dos 0 aos 17 anos de idade',
          'Dos 7 aos 18 anos de idade',
        ],
        correctIndex: 0,
        feedback: 'O Art. 4º, inciso I da LDB estabelece obrigatoriedade dos 4 aos 17 anos.',
        reference: 'LDB, Art. 4º, I',
      },
    ];
    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_questoes_efetiva_ja.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAuthorizedAdmin) {
    return null;
  }

  // Locked Admin Passcode Screen (password input + Admin button together)
  if (!unlocked) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#EBF4F6] text-[#0F4C5C] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>

          <div>
            <p className="text-xs font-medium text-[#0F4C5C]">Área Restrita · Administrador</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Acesso ao Painel Admin
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Digite a senha administrativa do Efetiva Já e clique em Admin para liberar acessos de
              alunos, gerenciar chaves e importar arquivos de questões.
            </p>
          </div>

          {loadingSecurity ? (
            <p className="text-sm text-slate-500">Carregando verificação de segurança...</p>
          ) : (
            <form onSubmit={handleUnlock} className="space-y-3">
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold text-slate-700"
              >
                Senha do Administrador
              </label>

              <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                <input
                  id="admin-passcode"
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Digite a senha do ADM"
                  autoComplete="current-password"
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
                />
                <button
                  type="submit"
                  disabled={!passInput.trim()}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Unlock className="w-4 h-4" />
                  Admin
                </button>
              </div>

              <p className="text-xs text-slate-500">
                Dica: {securitySetting?.hint || DEFAULT_ADMIN_PASSCODE_HINT}
              </p>

              {passError && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {passError}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  const pendingCount = users.filter((u) => u.accessStatus === 'pending').length;
  const shareableAppUrl =
    typeof window !== 'undefined'
      ? window.location.origin.replace('://ais-dev-', '://ais-pre-')
      : '';

  const copyTextSafe = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  const handleCopyAppLink = async () => {
    await copyTextSafe(shareableAppUrl);
    setStatusMsg('Link de compartilhamento (iPhone e Android) copiado!');
  };

  const handleShareForIPhone = async () => {
    const shareText = `Acesse o aplicativo Efetiva Já (Concurso de Pedagogia):\n${shareableAppUrl}\n\nNo iPhone: abra o link no Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Efetiva Já — Concurso de Pedagogia',
          text: 'Acesse o Efetiva Já! No iPhone, abra no Safari → Compartilhar → Adicionar à Tela de Início.',
          url: shareableAppUrl,
        });
        return;
      } catch {
        // User dismissed native share or unsupported; fall back to clipboard copy
      }
    }
    await copyTextSafe(shareText);
    setStatusMsg('Mensagem com link e passo a passo para iPhone copiada para enviar no WhatsApp!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F4C5C]">
            Administração · {adminProfile.email}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Painel do Administrador — Liberação de Acesso
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Libere contas Google cadastradas, crie chaves de acesso, altere sua senha ADM e importe
            arquivos de questões.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAllAdminData}
          disabled={loadingData}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          Atualizar lista
        </button>
      </div>

      {/* Shareable App Link Bar for iPhone & Android */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-[#0F4C5C]">
            Link do Aplicativo · Compatível com iPhone (Safari) e Android
          </p>
          <p className="font-mono text-xs sm:text-sm text-slate-800 truncate">{shareableAppUrl}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyAppLink}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            Copiar Link
          </button>
          <button
            type="button"
            onClick={handleShareForIPhone}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A47] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            Enviar p/ iPhone
          </button>
        </div>
      </section>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between gap-3">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Segmented Admin Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('alunos')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'alunos' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Alunos ({users.length}){pendingCount > 0 ? ` · ${pendingCount} pendente(s)` : ''}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('emails')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'emails' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MailPlus className="w-4 h-4" />
          Pré-autorizar Google ({authEmails.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('senhas')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'senhas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          Chaves e Senha ADM
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('arquivos')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'arquivos' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileUp className="w-4 h-4" />
          Importar Arquivos ({customQuestions.length})
        </button>
      </div>

      {/* TAB 1: REGISTERED STUDENTS */}
      {activeTab === 'alunos' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Usuários com Login Google
            </h2>
            <p className="text-xs text-slate-500">
              Libere ou revogue o acesso ao aplicativo com um clique e acompanhe o desempenho dos
              alunos.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const isSelfAdmin = u.uid === adminProfile.uid;
              return (
                <div
                  key={u.uid}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{u.displayName}</p>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          u.accessStatus === 'approved'
                            ? 'text-emerald-700'
                            : u.accessStatus === 'revoked'
                              ? 'text-red-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {u.role === 'admin'
                          ? 'Administrador'
                          : u.accessStatus === 'approved'
                            ? 'Liberado'
                            : u.accessStatus === 'revoked'
                              ? 'Bloqueado'
                              : 'Aguardando liberação'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {u.email}
                      {u.redeemedCode ? ` · Chave utilizada: ${u.redeemedCode}` : ''}
                    </p>
                    {(u.totalAnswered || 0) > 0 && (
                      <div className="max-w-sm pt-2">
                        <PerformanceBar
                          correct={u.totalCorrect || 0}
                          wrong={u.totalWrong || 0}
                          compact
                        />
                      </div>
                    )}
                  </div>

                  {!isSelfAdmin && (
                    <div className="flex items-center gap-2 shrink-0">
                      {u.accessStatus !== 'approved' ? (
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u, 'approved')}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Liberar Acesso
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u, 'revoked')}
                          className="min-h-[40px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <XCircle className="w-4 h-4" />
                          Bloquear Acesso
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: PRE-AUTHORIZED GOOGLE EMAILS */}
      {activeTab === 'emails' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Pré-autorizar E-mails Google
            </h2>
            <p className="text-xs text-slate-500">
              E-mails adicionados aqui recebem acesso liberado automaticamente no primeiro login com
              o Google.
            </p>
          </div>

          <form onSubmit={handleAddAuthorizedEmail} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="aluno@gmail.com"
              className="sm:col-span-5 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              placeholder="Nome do estudante (opcional)"
              className="sm:col-span-4 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Autorizar E-mail
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {authEmails.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">Nenhum e-mail pré-autorizado ainda.</p>
            ) : (
              authEmails.map((item) => (
                <div
                  key={item.emailKey}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.studentName}</p>
                    <p className="text-xs text-slate-500">
                      {item.email} · {item.active ? 'Ativo' : 'Desativado'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleAuthorizedEmailAdmin(item.emailKey, !item.active);
                        setAuthEmails((prev) =>
                          prev.map((x) =>
                            x.emailKey === item.emailKey ? { ...x, active: !x.active } : x,
                          ),
                        );
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {item.active ? 'Desativar' : 'Reativar'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAuthorizedEmailAdmin(item.emailKey);
                        setAuthEmails((prev) =>
                          prev.filter((x) => x.emailKey !== item.emailKey),
                        );
                      }}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                      aria-label="Remover e-mail"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB 3: RELEASE CODES & ADMIN PASSWORD */}
      {activeTab === 'senhas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Chaves / Senhas de Liberação para Alunos
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Crie uma chave que o aluno (ou você no aparelho dele) digita na tela de espera para
                liberar o app na hora.
              </p>
            </div>

            <form onSubmit={handleCreateAccessCode} className="space-y-3">
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="Código (ex.: EFETIVA-TURMA1)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-sm"
              />
              <input
                type="text"
                required
                value={newCodeLabel}
                onChange={(e) => setNewCodeLabel(e.target.value)}
                placeholder="Identificação (ex.: Turma Pedagogia 2026)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] inline-flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-4 h-4" />
                Criar Chave de Liberação
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {accessCodes.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">Nenhuma chave criada ainda.</p>
              ) : (
                accessCodes.map((c) => (
                  <div
                    key={c.code}
                    className="py-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-slate-900">{c.code}</p>
                      <p className="text-xs text-slate-500">
                        {c.label} · {c.active ? 'Ativa' : 'Pausada'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(c.code);
                          setStatusMsg(`Chave ${c.code} copiada.`);
                        }}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        aria-label="Copiar chave"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleAccessCodeAdmin(c.code, !c.active);
                          setAccessCodes((prev) =>
                            prev.map((x) => (x.code === c.code ? { ...x, active: !x.active } : x)),
                          );
                        }}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {c.active ? 'Pausar' : 'Ativar'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAccessCodeAdmin(c.code);
                          setAccessCodes((prev) => prev.filter((x) => x.code !== c.code));
                        }}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                        aria-label="Excluir chave"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Alterar Senha do Painel ADM
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Proteja o painel administrativo com sua própria senha secreta (armazenada em hash
                SHA-256).
              </p>
            </div>

            <form onSubmit={handleUpdateAdminPassword} className="space-y-3">
              <input
                type="password"
                required
                minLength={6}
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                placeholder="Nova senha do ADM (mín. 6 caracteres)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={newAdminHint}
                onChange={(e) => setNewAdminHint(e.target.value)}
                placeholder="Dica de lembrete (opcional)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 inline-flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                Salvar Nova Senha ADM
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 4: IMPORT ATTACHED QUESTION FILES */}
      {activeTab === 'arquivos' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Importar Arquivos de Questões (JSON ou CSV)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Anexe seus próprios arquivos de questões de Pedagogia para somar às 1.000 questões
                  nativas do Efetiva Já.
                </p>
              </div>
              <button
                type="button"
                onClick={downloadSampleJson}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-[#0F4C5C] hover:bg-[#EBF4F6] whitespace-nowrap"
              >
                Baixar modelo JSON
              </button>
            </div>

            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-[#0F4C5C] rounded-2xl p-6 cursor-pointer transition-colors bg-slate-50/50">
              <FileUp className="w-7 h-7 text-[#0F4C5C]" />
              <span className="text-sm font-semibold text-slate-800">
                Clique para selecionar arquivo .JSON ou .CSV/.TXT
              </span>
              <span className="text-xs text-slate-500 text-center">
                Formato CSV: enunciado;optA;optB;optC;optD;indiceCorreto(0-3);feedback;referencia;eixo;nivel(1-5)
              </span>
              <input
                type="file"
                accept=".json,.csv,.txt"
                onChange={handleFileImport}
                className="hidden"
              />
            </label>

            {importFeedback && (
              <p className="text-sm text-[#0F4C5C] bg-[#EBF4F6] rounded-xl px-4 py-3">
                {importFeedback}
              </p>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Adicionar Questão Manualmente
            </h3>
            <form onSubmit={handleAddSingleQuestion} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={singleTopic}
                  onChange={(e) => setSingleTopic(e.target.value as TopicId)}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  {TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <select
                  value={singleLevel}
                  onChange={(e) => setSingleLevel(Number(e.target.value) as DifficultyLevel)}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  <option value={1}>Nível 1 · Fundamentos</option>
                  <option value={2}>Nível 2 · Consolidação</option>
                  <option value={3}>Nível 3 · Intermediário</option>
                  <option value={4}>Nível 4 · Avançado</option>
                  <option value={5}>Nível 5 · Prova Completa</option>
                </select>
              </div>

              <textarea
                rows={3}
                required
                value={singleStatement}
                onChange={(e) => setSingleStatement(e.target.value)}
                placeholder="Enunciado completo da questão..."
                className="w-full p-3.5 rounded-xl border border-slate-300 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {singleOpts.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    required
                    value={opt}
                    onChange={(e) =>
                      setSingleOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                    }
                    placeholder={`Alternativa ${['A', 'B', 'C', 'D'][idx]}`}
                    className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={singleCorrect}
                  onChange={(e) => setSingleCorrect(Number(e.target.value))}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  <option value={0}>Gabarito: Alternativa A</option>
                  <option value={1}>Gabarito: Alternativa B</option>
                  <option value={2}>Gabarito: Alternativa C</option>
                  <option value={3}>Gabarito: Alternativa D</option>
                </select>
                <input
                  type="text"
                  value={singleRef}
                  onChange={(e) => setSingleRef(e.target.value)}
                  placeholder="Referência legal / autor (ex.: LDB, Art. 24)"
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <textarea
                rows={2}
                required
                value={singleFeedback}
                onChange={(e) => setSingleFeedback(e.target.value)}
                placeholder="Feedback pedagógico comentado para quem errar esta questão..."
                className="w-full p-3.5 rounded-xl border border-slate-300 text-sm"
              />

              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Salvar Questão no Banco
              </button>
            </form>
          </section>

          {customQuestions.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Questões Importadas pelo ADM ({customQuestions.length})
              </h3>
              <div className="divide-y divide-slate-100">
                {customQuestions.map((cq) => (
                  <div
                    key={cq.id}
                    className="py-3 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {cq.topicLabel} · Nível {cq.level} · {cq.reference}
                      </p>
                      <p className="text-sm text-slate-900 mt-0.5 line-clamp-2">{cq.statement}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCustomQuestionAdmin(cq.id);
                        await onRefreshCustomQuestions();
                      }}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                      aria-label="Excluir questão importada"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
