import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { BOOTSTRAPPED_ADMIN_EMAIL, db, emailToKey } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  AccessCodeRecord,
  AccessStatus,
  AdminSecuritySetting,
  AuthorizedEmailRecord,
  DifficultyLevel,
  ExamAttemptRecord,
  PedagogyQuestion,
  TopicId,
  UserProfile,
} from '../types';
import { TOPIC_LABEL_MAP } from '../data/pedagogy/questionBank';

function clampStr(val: string | null | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

/**
 * Loads or creates the authenticated user's profile in /users/{uid}.
 * Bootstrapped admin email gets immediate admin + approved access.
 * Non-admin users attempt creation with 'approved' first (succeeds ONLY if pre-authorized in /authorizedEmails),
 * otherwise fall back to 'pending' awaiting admin release or release-code redemption.
 */
export async function ensureUserProfile(fbUser: User): Promise<UserProfile> {
  const path = `users/${fbUser.uid}`;
  const ref = doc(db, 'users', fbUser.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  const isBootstrappedAdmin =
    fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    fbUser.emailVerified === true;

  if (snap.exists()) {
    const data = snap.data() as UserProfile;
    // Sync display name/photo if changed, preserving accessStatus/role
    const nextName = clampStr(fbUser.displayName || fbUser.email?.split('@')[0] || 'Estudante', 120);
    const nextPhoto = clampStr(fbUser.photoURL || '', 500);
    if (data.displayName !== nextName || data.photoURL !== nextPhoto) {
      try {
        await updateDoc(ref, {
          displayName: nextName,
          photoURL: nextPhoto,
          updatedAt: serverTimestamp(),
        });
        return { ...data, displayName: nextName, photoURL: nextPhoto };
      } catch {
        // Non-critical profile sync failure; return existing profile
      }
    }
    return data;
  }

  const basePayload = {
    uid: fbUser.uid,
    displayName: clampStr(fbUser.displayName || fbUser.email?.split('@')[0] || 'Estudante', 120),
    email: clampStr(fbUser.email || '', 180),
    photoURL: clampStr(fbUser.photoURL || '', 500),
    redeemedCode: '',
    totalAnswered: 0,
    totalCorrect: 0,
    totalWrong: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isBootstrappedAdmin) {
    const adminDoc = { ...basePayload, role: 'admin' as const, accessStatus: 'approved' as const };
    try {
      await setDoc(ref, adminDoc);
      return adminDoc;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  // First try creating as 'approved' (Firestore rules allow this ONLY if email is active in /authorizedEmails)
  try {
    const preAuthDoc = { ...basePayload, role: 'student' as const, accessStatus: 'approved' as const };
    await setDoc(ref, preAuthDoc);
    return preAuthDoc;
  } catch {
    // Expected permission denial if not pre-authorized -> create as 'pending'
    const pendingDoc = { ...basePayload, role: 'student' as const, accessStatus: 'pending' as const };
    try {
      await setDoc(ref, pendingDoc);
      return pendingDoc;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
}

export async function refreshUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Redeems an admin-issued access code for a pending user.
 * Security is strictly enforced server-side in firestore.rules against /accessCodes/{code}.
 */
export async function redeemAccessCode(uid: string, rawCode: string): Promise<boolean> {
  const normalized = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (normalized.length < 4 || normalized.length > 64) {
    return false;
  }
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      accessStatus: 'approved',
      redeemedCode: normalized,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    // Permission denied means code is invalid, inactive, or account was revoked
    return false;
  }
}

/**
 * Saves an immutable completed exam/practice attempt and updates the user's aggregate counters.
 */
export async function saveExamAttempt(
  profile: UserProfile,
  attemptInput: Omit<ExamAttemptRecord, 'attemptId' | 'userId' | 'createdAt'>,
): Promise<ExamAttemptRecord> {
  const attemptId = makeSafeId('att');
  const attemptPath = `users/${profile.uid}/attempts/${attemptId}`;
  const attemptRef = doc(db, 'users', profile.uid, 'attempts', attemptId);

  const boundedWrongIds = attemptInput.wrongQuestionIds.slice(0, 100);
  const boundedWrongOpts = attemptInput.wrongSelectedOptions.slice(0, 100);

  const payload = {
    attemptId,
    userId: profile.uid,
    mode: attemptInput.mode,
    level: Math.max(0, Math.min(5, Math.round(attemptInput.level))),
    title: clampStr(attemptInput.title, 160),
    totalQuestions: Math.max(1, Math.min(200, Math.round(attemptInput.totalQuestions))),
    correctCount: Math.max(0, Math.min(200, Math.round(attemptInput.correctCount))),
    wrongCount: Math.max(0, Math.min(200, Math.round(attemptInput.wrongCount))),
    percentage: Math.max(0, Math.min(100, Number(attemptInput.percentage.toFixed(1)))),
    durationSeconds: Math.max(0, Math.min(86400, Math.round(attemptInput.durationSeconds))),
    wrongQuestionIds: boundedWrongIds,
    wrongSelectedOptions: boundedWrongOpts,
    topicSummary: attemptInput.topicSummary,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(attemptRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, attemptPath);
  }

  // Update aggregate counters on /users/{uid}
  const userPath = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      totalAnswered: Math.min(1000000, (profile.totalAnswered || 0) + payload.totalQuestions),
      totalCorrect: Math.min(1000000, (profile.totalCorrect || 0) + payload.correctCount),
      totalWrong: Math.min(1000000, (profile.totalWrong || 0) + payload.wrongCount),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }

  return {
    ...payload,
    createdAt: { toDate: () => new Date() },
  };
}

export async function fetchUserAttempts(uid: string): Promise<ExamAttemptRecord[]> {
  const path = `users/${uid}/attempts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'attempts'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ExamAttemptRecord);
  } catch (err) {
    // Fallback without orderBy if composite index is still building
    try {
      const qFallback = query(
        collection(db, 'users', uid, 'attempts'),
        where('userId', '==', uid),
        limit(60),
      );
      const snap = await getDocs(qFallback);
      const rows = snap.docs.map((d) => d.data() as ExamAttemptRecord);
      return rows.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
    } catch (innerErr) {
      handleFirestoreError(innerErr ?? err, OperationType.LIST, path);
    }
  }
}

// ==================== CUSTOM QUESTIONS (ADMIN IMPORTED) ====================

export async function fetchCustomQuestions(): Promise<PedagogyQuestion[]> {
  const path = 'customQuestions';
  try {
    const q = query(
      collection(db, path),
      where('level', '>=', 1),
      where('level', '<=', 5),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d, idx) => {
      const data = d.data() as {
        id: string;
        topic: TopicId;
        level: DifficultyLevel;
        statement: string;
        options: string[];
        correctIndex: number;
        feedback: string;
        reference: string;
      };
      return {
        id: data.id,
        number: 1001 + idx,
        topic: data.topic,
        topicLabel: TOPIC_LABEL_MAP[data.topic] || 'Pedagogia (Importada)',
        level: data.level,
        bancaStyle: 'Arquivo Importado (ADM)',
        statement: data.statement,
        options: data.options,
        correctIndex: data.correctIndex,
        feedback: data.feedback,
        reference: data.reference || 'Material Anexado pelo Administrador',
        isCustom: true,
      };
    });
  } catch {
    return [];
  }
}

export async function importCustomQuestionsAdmin(
  adminUid: string,
  items: Array<{
    topic: TopicId;
    level: DifficultyLevel;
    statement: string;
    options: string[];
    correctIndex: number;
    feedback: string;
    reference: string;
  }>,
): Promise<number> {
  let imported = 0;
  for (const item of items.slice(0, 50)) {
    const id = makeSafeId('cq');
    const path = `customQuestions/${id}`;
    const cleanOptions = item.options.slice(0, 5).map((o) => clampStr(o, 400)).filter(Boolean);
    if (cleanOptions.length < 2) continue;
    const safeCorrect = Math.max(0, Math.min(cleanOptions.length - 1, item.correctIndex));

    try {
      await setDoc(doc(db, 'customQuestions', id), {
        id,
        topic: clampStr(item.topic || 'ldb', 80),
        level: Math.max(1, Math.min(5, Math.round(item.level || 1))),
        statement: clampStr(item.statement, 2000),
        options: cleanOptions,
        correctIndex: safeCorrect,
        feedback: clampStr(item.feedback || 'Consulte a referência pedagógica indicada.', 2000),
        reference: clampStr(item.reference || 'Arquivo Anexado', 200),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
      });
      imported++;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
  return imported;
}

export async function deleteCustomQuestionAdmin(questionId: string): Promise<void> {
  const path = `customQuestions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'customQuestions', questionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ==================== ADMIN MANAGEMENT ====================

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateUserAccessAdmin(uid: string, accessStatus: AccessStatus): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      accessStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchAuthorizedEmailsAdmin(): Promise<AuthorizedEmailRecord[]> {
  const path = 'authorizedEmails';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AuthorizedEmailRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addAuthorizedEmailAdmin(
  adminUid: string,
  email: string,
  studentName: string,
): Promise<AuthorizedEmailRecord> {
  const cleanEmail = clampStr(email.toLowerCase(), 180);
  const key = emailToKey(cleanEmail).slice(0, 128);
  const path = `authorizedEmails/${key}`;
  const ref = doc(db, 'authorizedEmails', key);
  const cleanName = clampStr(studentName || cleanEmail.split('@')[0], 120);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { active: true, studentName: cleanName });
      const prev = existing.data() as AuthorizedEmailRecord;
      return { ...prev, active: true, studentName: cleanName };
    }
    const payload = {
      emailKey: key,
      email: cleanEmail,
      studentName: cleanName,
      active: true,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function toggleAuthorizedEmailAdmin(emailKey: string, active: boolean): Promise<void> {
  const path = `authorizedEmails/${emailKey}`;
  try {
    await updateDoc(doc(db, 'authorizedEmails', emailKey), { active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAuthorizedEmailAdmin(emailKey: string): Promise<void> {
  const path = `authorizedEmails/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'authorizedEmails', emailKey));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchAccessCodesAdmin(): Promise<AccessCodeRecord[]> {
  const path = 'accessCodes';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AccessCodeRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createAccessCodeAdmin(
  adminUid: string,
  rawCode: string,
  label: string,
): Promise<AccessCodeRecord> {
  const code = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 64);
  const path = `accessCodes/${code}`;
  const ref = doc(db, 'accessCodes', code);
  const cleanLabel = clampStr(label || 'Chave de Liberação', 120);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { active: true, label: cleanLabel });
      const prev = existing.data() as AccessCodeRecord;
      return { ...prev, active: true, label: cleanLabel };
    }
    const payload = {
      code,
      label: cleanLabel,
      active: true,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function toggleAccessCodeAdmin(code: string, active: boolean): Promise<void> {
  const path = `accessCodes/${code}`;
  try {
    await updateDoc(doc(db, 'accessCodes', code), { active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAccessCodeAdmin(code: string): Promise<void> {
  const path = `accessCodes/${code}`;
  try {
    await deleteDoc(doc(db, 'accessCodes', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function getAdminSecuritySetting(): Promise<AdminSecuritySetting | null> {
  const path = 'appSettings/adminSecurity';
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'adminSecurity'));
    return snap.exists() ? (snap.data() as AdminSecuritySetting) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveAdminSecuritySetting(
  adminUid: string,
  passwordHash: string,
  hint: string,
): Promise<void> {
  const path = 'appSettings/adminSecurity';
  try {
    await setDoc(doc(db, 'appSettings', 'adminSecurity'), {
      passwordHash,
      hint: clampStr(hint, 120),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
