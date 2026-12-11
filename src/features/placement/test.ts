import type { Level } from '../onboarding/model.ts';

export interface PlacementQuestion {
  id: string;
  level: Level;
  promptAr: string;
  promptEn: string;
  options: string[];
  correctIndex: number;
  explanationAr: string;
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'pl_a1_1',
    level: 'A1',
    promptAr: 'اختر الفعل الصحيح للمضارع البسيط مع الضمير المفرد الغائب (She):',
    promptEn: 'She ___ to school every morning.',
    options: ['go', 'goes', 'going', 'is go'],
    correctIndex: 1,
    explanationAr: 'في المضارع البسيط نضيف -s أو -es للفعل مع (he / she / it)، لذلك نستخدم goes.',
  },
  {
    id: 'pl_a1_2',
    level: 'A1',
    promptAr: 'اختر أداة التعريف أو التنكير المناسبة:',
    promptEn: 'My brother is ___ engineer in Cairo.',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 1,
    explanationAr: 'نستخدم an قبل الاسم المفرد المعدود الذي يبدأ بصوت متحرك مثل engineer.',
  },
  {
    id: 'pl_a2_1',
    level: 'A2',
    promptAr: 'أكمل الجملة بصيغة الماضي البسيط:',
    promptEn: 'We ___ a great documentary last night.',
    options: ['watch', 'watched', 'watching', 'have watch'],
    correctIndex: 1,
    explanationAr: 'وجود last night يدل على الماضي البسيط، والفعل المنتظم يأخذ -ed ليصبح watched.',
  },
  {
    id: 'pl_a2_2',
    level: 'A2',
    promptAr: 'اختر صيغة المقارنة الصحيحة:',
    promptEn: 'This exercise is ___ than the previous one.',
    options: ['easy', 'easier', 'easiest', 'more easy'],
    correctIndex: 1,
    explanationAr: 'الصفة القصيرة التي تنتهي بـ y تتحول إلى -ier عند المقارنة مع than: easier.',
  },
  {
    id: 'pl_b1_1',
    level: 'B1',
    promptAr: 'اختر الزمن المناسب للتعبير عن خبرة حياتية بدون وقت محدد:',
    promptEn: 'I ___ never ___ to London, but I hope to go soon.',
    options: ['have / been', 'did / went', 'am / going', 'was / been'],
    correctIndex: 0,
    explanationAr: 'نستخدم المضارع التام (have/has + التصريف الثالث) للتعبير عن التجارب الحياتية مع never.',
  },
  {
    id: 'pl_b1_2',
    level: 'B1',
    promptAr: 'أكمل الجملة الشرطية من النوع الثاني (تخيل غير واقعي في الحاضر):',
    promptEn: 'If I ___ more free time, I would learn Spanish.',
    options: ['have', 'had', 'will have', 'would have'],
    correctIndex: 1,
    explanationAr: 'في الحالة الشرطية الثانية نستخدم الماضي البسيط بعد if (had)، وwould + المصدر في جواب الشرط.',
  },
  {
    id: 'pl_b2_1',
    level: 'B2',
    promptAr: 'حوّل المعنى إلى صيغة المبني للمجهول في الماضي:',
    promptEn: 'The new bridge ___ in 2022.',
    options: ['built', 'was built', 'is building', 'has built'],
    correctIndex: 1,
    explanationAr: 'الجسر لم يبنِ نفسه بل بُني، وبما أن التاريخ في الماضي (2022) نستخدم was + التصريف الثالث: was built.',
  },
  {
    id: 'pl_b2_2',
    level: 'B2',
    promptAr: 'اختر الفعل المتبوع بصيغة -ing (Gerund):',
    promptEn: 'She suggested ___ earlier to avoid traffic.',
    options: ['leave', 'to leave', 'leaving', 'left'],
    correctIndex: 2,
    explanationAr: 'الفعل suggest يتبعه دائماً اسم أو فعل مضاف له -ing (leaving) وليس to + المصدر.',
  },
  {
    id: 'pl_c1_1',
    level: 'C1',
    promptAr: 'أكمل جملة التقديم والتأخير (Negative Inversion) بعد عبارة نفي:',
    promptEn: 'Not only ___ the report on time, but she also presented it clearly.',
    options: ['she finished', 'did she finish', 'finished she', 'she did finish'],
    correctIndex: 1,
    explanationAr: 'عندما تبدأ الجملة بعبارة نفي مثل Not only نقدم الفعل المساعد (did) على الفاعل (she) ثم نضع الفعل في المصدر.',
  },
  {
    id: 'pl_c1_2',
    level: 'C1',
    promptAr: 'اختر الرابط المنطقي المتقدم الدال على التناقض:',
    promptEn: '___ the initial setbacks, the team delivered the project ahead of schedule.',
    options: ['Although', 'Despite', 'However', 'Whereas'],
    correctIndex: 1,
    explanationAr: 'كلمة Despite يتبعها اسم أو عبارة اسمية (the initial setbacks)، بينما Although وWhereas يتبعهما جملة كاملة.',
  },
];

export interface PlacementResult {
  recommendedLevel: Level;
  correctCount: number;
  totalCount: number;
  accuracy: number;
  levelScores: Record<Level, { correct: number; total: number }>;
}

const ORDERED_LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export function evaluatePlacementTest(
  answers: (number | null)[],
  questions: PlacementQuestion[] = PLACEMENT_QUESTIONS,
): PlacementResult {
  const levelScores: Record<Level, { correct: number; total: number }> = {
    A1: { correct: 0, total: 0 },
    A2: { correct: 0, total: 0 },
    B1: { correct: 0, total: 0 },
    B2: { correct: 0, total: 0 },
    C1: { correct: 0, total: 0 },
  };

  let correctCount = 0;
  questions.forEach((q, idx) => {
    levelScores[q.level].total += 1;
    if (answers[idx] === q.correctIndex) {
      levelScores[q.level].correct += 1;
      correctCount += 1;
    }
  });

  // Highest consecutive level where user answered at least half of that level's questions
  let recommendedLevel: Level = 'A1';
  for (const lvl of ORDERED_LEVELS) {
    const s = levelScores[lvl];
    if (s.total > 0 && s.correct >= Math.ceil(s.total / 2)) {
      recommendedLevel = lvl;
    } else {
      break;
    }
  }

  const totalCount = questions.length;
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return {
    recommendedLevel,
    correctCount,
    totalCount,
    accuracy,
    levelScores,
  };
}
