import {
  DifficultyLevel,
  ExamLevelConfig,
  PedagogyQuestion,
  SprintExamConfig,
  TopicId,
} from '../../types';
import { PART1_CONCEPTS } from './part1_legislacao';
import { PART2_CONCEPTS } from './part2_direitos_teorias';
import { PART3_CONCEPTS } from './part3_tendencias_didatica';
import { PART4_CONCEPTS } from './part4_avaliacao_inclusao';
import { PART5_CONCEPTS } from './part5_alfabetizacao_gestao';
import { PedagogyConceptSeed } from './types';

export interface TopicMeta {
  id: TopicId;
  label: string;
  shortLabel: string;
  description: string;
}

export const TOPICS: TopicMeta[] = [
  {
    id: 'ldb',
    label: 'LDB — Lei nº 9.394/1996',
    shortLabel: 'LDB 9.394/96',
    description: 'Princípios, níveis, etapas, incumbências e financiamento na Lei de Diretrizes e Bases.',
  },
  {
    id: 'bncc',
    label: 'BNCC — Base Nacional Comum',
    shortLabel: 'BNCC',
    description: 'Competências Gerais, Campos de Experiência, Áreas do Conhecimento e habilidades.',
  },
  {
    id: 'eca_legislacao',
    label: 'ECA, CF/88, PNE e FUNDEB',
    shortLabel: 'ECA e Legislação',
    description: 'Proteção integral, direitos educacionais, Piso do Magistério, FUNDEB e DCNs.',
  },
  {
    id: 'teorias_aprendizagem',
    label: 'Teorias da Aprendizagem',
    shortLabel: 'Teorias',
    description: 'Piaget, Vygotsky, Wallon, Ausubel, Skinner, Gardner, Rogers e metacognição.',
  },
  {
    id: 'tendencias_freire',
    label: 'Tendências Pedagógicas e Freire',
    shortLabel: 'Tendências e Freire',
    description: 'Tendências liberais e progressistas (Libâneo, Saviani), Paulo Freire e Freinet.',
  },
  {
    id: 'didatica_ppp',
    label: 'Didática, Planejamento e PPP',
    shortLabel: 'Didática e PPP',
    description: 'Projeto Político-Pedagógico, planos de aula, metodologias ativas e coordenação.',
  },
  {
    id: 'avaliacao',
    label: 'Avaliação da Aprendizagem',
    shortLabel: 'Avaliação',
    description: 'Luckesi, Hoffmann, Perrenoud, feedback formativo, portfólios, SAEB e IDEB.',
  },
  {
    id: 'educacao_inclusiva',
    label: 'Educação Inclusiva, AEE e LBI',
    shortLabel: 'Inclusão e AEE',
    description: 'LBI 13.146/2015, AEE, DUA, TEA, Libras, Braille, altas habilidades e dislexia.',
  },
  {
    id: 'alfabetizacao_infantil',
    label: 'Alfabetização, Letramento e Infantil',
    shortLabel: 'Alfabetização',
    description: 'Magda Soares, Emília Ferreiro, DCNEI, brincar, consciência fonológica e gêneros.',
  },
  {
    id: 'gestao_curriculo',
    label: 'Gestão Democrática e Currículo',
    shortLabel: 'Gestão e Currículo',
    description: 'Conselho Escolar, teorias do currículo, interdisciplinaridade e ética docente.',
  },
];

export const TOPIC_LABEL_MAP: Record<TopicId, string> = TOPICS.reduce(
  (acc, t) => {
    acc[t.id] = t.label;
    return acc;
  },
  {} as Record<TopicId, string>,
);

export const EXAM_LEVELS: ExamLevelConfig[] = [
  {
    level: 1,
    title: 'Nível 1 · Fundamentos',
    subtitle: 'Conceitos essenciais e base legal',
    questionCount: 20,
    minutes: 30,
    passingPercent: 60,
    focusLabel: 'Identificação conceitual direta',
    description:
      'Ideal para fixar artigos-chave da LDB, BNCC, ECA e os conceitos centrais dos principais teóricos da Pedagogia.',
  },
  {
    level: 2,
    title: 'Nível 2 · Consolidação',
    subtitle: 'Finalidades pedagógicas e normas',
    questionCount: 30,
    minutes: 45,
    passingPercent: 65,
    focusLabel: 'Relação norma-finalidade',
    description:
      'Aprofunda a compreensão das finalidades legais, atribuições docentes e aplicações práticas da teoria pedagógica.',
  },
  {
    level: 3,
    title: 'Nível 3 · Intermediário',
    subtitle: 'Estudos de caso em sala de aula',
    questionCount: 40,
    minutes: 60,
    passingPercent: 70,
    focusLabel: 'Situações-problema escolares',
    description:
      'Simula situações reais vividas em escolas públicas, exigindo tomada de decisão pedagógica fundamentada na legislação.',
  },
  {
    level: 4,
    title: 'Nível 4 · Avançado',
    subtitle: 'Pegadinhas de banca e análise de exceções',
    questionCount: 50,
    minutes: 75,
    passingPercent: 75,
    focusLabel: 'Identificação da alternativa incorreta',
    description:
      'Treina olhar clínico para pegadinhas clássicas de FCC, VUNESP, FGV e CEBRASPE envolvendo exceções legais e teóricas.',
  },
  {
    level: 5,
    title: 'Nível 5 · Prova Completa',
    subtitle: 'Simulado real de concurso público',
    questionCount: 60,
    minutes: 90,
    passingPercent: 80,
    focusLabel: 'Síntese crítica interdisciplinar',
    description:
      'Prova completa com 60 questões de alta complexidade cobrindo igualmente todos os 10 eixos da Pedagogia para aprovação.',
  },
];

/**
 * 5 Simulados Reta Final (10 dias antes da prova) — 70 questões cada (7 de cada um dos 10 eixos).
 * As 5 provas são 100% disjuntas (350 questões inéditas entre si) e evoluem progressivamente até a véspera.
 */
export const RETA_FINAL_SIMULADOS: SprintExamConfig[] = [
  {
    id: 1,
    dayLabel: '10 dias antes',
    title: 'Reta Final · Simulado 1 (Dia 10)',
    subtitle: 'Diagnóstico completo do edital',
    questionCount: 70,
    minutes: 105,
    passingPercent: 70,
    description:
      '70 questões cobrindo os 10 eixos da Pedagogia (7 por eixo) para mapear pontos fortes e lacunas no início dos 10 dias finais.',
    levelMix: { 1: 2, 2: 2, 3: 1, 4: 1, 5: 1 },
    levelOffsets: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  },
  {
    id: 2,
    dayLabel: '8 dias antes',
    title: 'Reta Final · Simulado 2 (Dia 8)',
    subtitle: 'Consolidação normativa e prática',
    questionCount: 70,
    minutes: 105,
    passingPercent: 72,
    description:
      '70 questões inéditas equilibrando LDB, BNCC, ECA, Teorias, Avaliação e Inclusão com foco em finalidades e situações escolares.',
    levelMix: { 1: 1, 2: 2, 3: 2, 4: 1, 5: 1 },
    levelOffsets: { 1: 2, 2: 2, 3: 1, 4: 1, 5: 1 },
  },
  {
    id: 3,
    dayLabel: '6 dias antes',
    title: 'Reta Final · Simulado 3 (Dia 6)',
    subtitle: 'Estudos de caso e interpretação de banca',
    questionCount: 70,
    minutes: 105,
    passingPercent: 75,
    description:
      '70 questões com ênfase em casos reais de sala de aula, planejamento, avaliação e pegadinhas recorrentes de concursos.',
    levelMix: { 1: 1, 2: 1, 3: 2, 4: 2, 5: 1 },
    levelOffsets: { 1: 3, 2: 4, 3: 3, 4: 2, 5: 2 },
  },
  {
    id: 4,
    dayLabel: '4 dias antes',
    title: 'Reta Final · Simulado 4 (Dia 4)',
    subtitle: 'Intensivo anti-pegadinhas e alto nível',
    questionCount: 70,
    minutes: 105,
    passingPercent: 75,
    description:
      '70 questões de nível intermediário a avançado abrangendo todo o conteúdo programático para blindar você contra exceções.',
    levelMix: { 1: 0, 2: 1, 3: 2, 4: 2, 5: 2 },
    levelOffsets: { 1: 4, 2: 5, 3: 5, 4: 4, 5: 3 },
  },
  {
    id: 5,
    dayLabel: '2 dias antes',
    title: 'Reta Final · Simulado 5 (Dia 2)',
    subtitle: 'Ensaio geral padrão prova oficial',
    questionCount: 70,
    minutes: 105,
    passingPercent: 80,
    description:
      '70 questões de alta exigência cobrindo igualmente todos os 10 eixos da Pedagogia no ritmo real do dia da prova.',
    levelMix: { 1: 0, 2: 1, 3: 1, 4: 2, 5: 3 },
    levelOffsets: { 1: 4, 2: 6, 3: 7, 4: 6, 5: 5 },
  },
];

const ALL_CONCEPTS: PedagogyConceptSeed[] = [
  ...PART1_CONCEPTS,
  ...PART2_CONCEPTS,
  ...PART3_CONCEPTS,
  ...PART4_CONCEPTS,
  ...PART5_CONCEPTS,
];

// Deterministic hash-based shuffle so option ordering is well-distributed across A, B, C, D and stable across sessions
function deterministicShuffle<T>(items: T[], seed: number): { shuffled: T[]; newIndexOfZero: number } {
  const indexed = items.map((item, idx) => ({ item, idx }));
  let s = seed >>> 0;
  for (let i = indexed.length - 1; i > 0; i--) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = indexed[i];
    indexed[i] = indexed[j];
    indexed[j] = tmp;
  }
  const newIndexOfZero = indexed.findIndex((x) => x.idx === 0);
  return {
    shuffled: indexed.map((x) => x.item),
    newIndexOfZero,
  };
}

function build1000Questions(): PedagogyQuestion[] {
  // Group concepts by topic so distractors always come from plausible peer concepts in the SAME subject
  const byTopic: Record<TopicId, PedagogyConceptSeed[]> = {
    ldb: [],
    bncc: [],
    eca_legislacao: [],
    teorias_aprendizagem: [],
    tendencias_freire: [],
    didatica_ppp: [],
    avaliacao: [],
    educacao_inclusiva: [],
    alfabetizacao_infantil: [],
    gestao_curriculo: [],
  };

  for (const c of ALL_CONCEPTS) {
    byTopic[c.topic].push(c);
  }

  const questions: PedagogyQuestion[] = [];
  let globalNumber = 1;

  for (const topicMeta of TOPICS) {
    const group = byTopic[topicMeta.id];
    const len = group.length; // 20 concepts per topic -> 20 * 5 = 100 questions per topic -> 1000 total!

    for (let i = 0; i < len; i++) {
      const c = group[i];
      const peer1 = group[(i + 3) % len];
      const peer2 = group[(i + 7) % len];
      const peer3 = group[(i + 11) % len];
      const peer4 = group[(i + 15) % len];

      // === LEVEL 1: Conceitual / Fundamentos ===
      {
        const num = globalNumber++;
        const rawOptions = [
          c.coreDefinition,
          c.commonTrap,
          peer1.coreDefinition,
          peer2.commonTrap,
        ];
        const { shuffled, newIndexOfZero } = deterministicShuffle(rawOptions, num * 7919 + 17);
        questions.push({
          id: `Q${String(num).padStart(4, '0')}`,
          number: num,
          topic: c.topic,
          topicLabel: topicMeta.label,
          level: 1,
          bancaStyle: 'Fundamentos Conceituais',
          statement: `De acordo com ${c.reference}, assinale a alternativa que define corretamente o conceito relacionado a "${c.term}":`,
          options: shuffled,
          correctIndex: newIndexOfZero,
          feedback: `${c.explanation} Atenção à pegadinha clássica: é incorreto afirmar que "${c.commonTrap}"`,
          reference: c.reference,
        });
      }

      // === LEVEL 2: Finalidade e Aplicação Normativa ===
      {
        const num = globalNumber++;
        const rawOptions = [
          c.practicalPurpose,
          peer2.practicalPurpose,
          peer3.practicalPurpose,
          `Substituir o previsto em ${c.reference}, pois ${c.commonTrap.charAt(0).toLowerCase()}${c.commonTrap.slice(1)}`,
        ];
        const { shuffled, newIndexOfZero } = deterministicShuffle(rawOptions, num * 6271 + 43);
        questions.push({
          id: `Q${String(num).padStart(4, '0')}`,
          number: num,
          topic: c.topic,
          topicLabel: topicMeta.label,
          level: 2,
          bancaStyle: 'Finalidade Pedagógica',
          statement: `No estudo de ${topicMeta.shortLabel}, especificamente sobre "${c.term}" (${c.reference}), qual é a finalidade pedagógica essencial dessa diretriz ou concepção?`,
          options: shuffled,
          correctIndex: newIndexOfZero,
          feedback: `A finalidade central de "${c.term}" é ${c.practicalPurpose.charAt(0).toLowerCase()}${c.practicalPurpose.slice(1)} ${c.explanation}`,
          reference: c.reference,
        });
      }

      // === LEVEL 3: Estudo de Caso Escolar ===
      {
        const num = globalNumber++;
        const rawOptions = [
          c.correctCaseAction,
          peer1.correctCaseAction,
          peer4.correctCaseAction,
          `Validar a conduta restritiva apresentada no caso, considerando que ${c.commonTrap.charAt(0).toLowerCase()}${c.commonTrap.slice(1)}`,
        ];
        const { shuffled, newIndexOfZero } = deterministicShuffle(rawOptions, num * 4999 + 89);
        questions.push({
          id: `Q${String(num).padStart(4, '0')}`,
          number: num,
          topic: c.topic,
          topicLabel: topicMeta.label,
          level: 3,
          bancaStyle: 'Estudo de Caso Escolar',
          statement: `Analise a situação escolar a seguir: ${c.schoolCase} À luz de ${c.reference}, qual deve ser a conduta pedagogicamente adequada?`,
          options: shuffled,
          correctIndex: newIndexOfZero,
          feedback: `Na situação apresentada, a conduta correta baseia-se em ${c.reference}: ${c.correctCaseAction} ${c.explanation}`,
          reference: c.reference,
        });
      }

      // === LEVEL 4: Análise de Incorreta / Pegadinha de Banca ===
      {
        const num = globalNumber++;
        const rawOptions = [
          c.commonTrap, // The ONLY incorrect statement!
          c.coreDefinition,
          c.criticalSynthesis,
          peer3.criticalSynthesis,
        ];
        const { shuffled, newIndexOfZero } = deterministicShuffle(rawOptions, num * 3571 + 131);
        questions.push({
          id: `Q${String(num).padStart(4, '0')}`,
          number: num,
          topic: c.topic,
          topicLabel: topicMeta.label,
          level: 4,
          bancaStyle: 'Análise de Incorreta (Pegadinha)',
          statement: `Sobre "${c.term}" e temas correlatos de ${topicMeta.shortLabel}, assinale a alternativa INCORRETA segundo ${c.reference}:`,
          options: shuffled,
          correctIndex: newIndexOfZero,
          feedback: `Esta questão pedia a alternativa INCORRETA. A pegadinha está em afirmar que "${c.commonTrap}" — o que contraria ${c.reference}. Lembre-se: ${c.explanation}`,
          reference: c.reference,
        });
      }

      // === LEVEL 5: Síntese Crítica — Padrão Prova Completa ===
      {
        const num = globalNumber++;
        const rawOptions = [
          c.criticalSynthesis,
          c.commonTrap,
          peer1.commonTrap,
          peer4.commonTrap,
        ];
        const { shuffled, newIndexOfZero } = deterministicShuffle(rawOptions, num * 8831 + 211);
        questions.push({
          id: `Q${String(num).padStart(4, '0')}`,
          number: num,
          topic: c.topic,
          topicLabel: topicMeta.label,
          level: 5,
          bancaStyle: 'Síntese Crítica de Concurso',
          statement: `Considerando os fundamentos atuais da Pedagogia brasileira e o disposto em ${c.reference} acerca de "${c.term}", assinale a única proposição inteiramente CORRETA:`,
          options: shuffled,
          correctIndex: newIndexOfZero,
          feedback: `A síntese correta alinha-se integralmente a ${c.reference}: ${c.criticalSynthesis} ${c.explanation}`,
          reference: c.reference,
        });
      }
    }
  }

  return questions;
}

export const BUILTIN_QUESTIONS: PedagogyQuestion[] = build1000Questions();

/**
 * Selects a balanced set of questions across all 10 pedagogy topics for a given Mock Exam level (1–5).
 * Prioritizes questions the student hasn't seen recently or previously missed.
 */
export function buildMockExamQuestions(
  allQuestions: PedagogyQuestion[],
  level: DifficultyLevel,
  count: number,
  prioritizeIds: Set<string> = new Set(),
): PedagogyQuestion[] {
  const levelPool = allQuestions.filter((q) => q.level === level);
  const perTopicTarget = Math.max(1, Math.floor(count / TOPICS.length));
  const selected: PedagogyQuestion[] = [];
  const usedIds = new Set<string>();

  // Shuffle helper using Fisher-Yates
  const shuffleArray = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Pick balanced questions across all 10 topics
  for (const t of TOPICS) {
    const topicCandidates = levelPool.filter((q) => q.topic === t.id);
    const prioritized = shuffleArray(topicCandidates.filter((q) => prioritizeIds.has(q.id)));
    const regular = shuffleArray(topicCandidates.filter((q) => !prioritizeIds.has(q.id)));
    const ordered = [...prioritized, ...regular];

    for (const q of ordered.slice(0, perTopicTarget)) {
      selected.push(q);
      usedIds.add(q.id);
    }
  }

  // Fill any remaining slots if count isn't an exact multiple of 10
  if (selected.length < count) {
    const remaining = shuffleArray(levelPool.filter((q) => !usedIds.has(q.id)));
    for (const q of remaining) {
      if (selected.length >= count) break;
      selected.push(q);
      usedIds.add(q.id);
    }
  }

  // Fallback to other levels if custom pool is small
  if (selected.length < count) {
    const fallback = shuffleArray(allQuestions.filter((q) => !usedIds.has(q.id)));
    for (const q of fallback) {
      if (selected.length >= count) break;
      selected.push(q);
    }
  }

  return shuffleArray(selected);
}

/**
 * Builds a deterministic, non-overlapping 70-question mock exam for one of the 5 "Reta Final (10 Dias)" exams.
 * Guarantees exactly 7 questions from EACH of the 10 Pedagogy topics (70 total) with progressive difficulty mix.
 */
export function buildSprintExamQuestions(
  allQuestions: PedagogyQuestion[],
  sprintId: 1 | 2 | 3 | 4 | 5,
): PedagogyQuestion[] {
  const cfg = RETA_FINAL_SIMULADOS.find((s) => s.id === sprintId) || RETA_FINAL_SIMULADOS[0];
  const selected: PedagogyQuestion[] = [];
  const usedIds = new Set<string>();
  const levels: DifficultyLevel[] = [1, 2, 3, 4, 5];

  for (const t of TOPICS) {
    for (const lv of levels) {
      const needed = cfg.levelMix[lv];
      if (needed <= 0) continue;
      const offset = cfg.levelOffsets[lv];
      const pool = allQuestions.filter((q) => q.topic === t.id && q.level === lv);
      const slice = pool.slice(offset, offset + needed);
      for (const q of slice) {
        if (!usedIds.has(q.id)) {
          selected.push(q);
          usedIds.add(q.id);
        }
      }
    }
  }

  // Fallback fill if custom pool ever falls short of 70
  if (selected.length < cfg.questionCount) {
    for (const q of allQuestions) {
      if (selected.length >= cfg.questionCount) break;
      if (!usedIds.has(q.id)) {
        selected.push(q);
        usedIds.add(q.id);
      }
    }
  }

  const { shuffled } = deterministicShuffle(selected, sprintId * 104729 + 313);
  return shuffled;
}
