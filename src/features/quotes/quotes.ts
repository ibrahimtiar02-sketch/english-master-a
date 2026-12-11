export type QuoteCategory = 'life' | 'success' | 'learning' | 'leadership';

export interface WisdomQuote {
  id: string;
  category: QuoteCategory;
  authorEn: string;
  authorAr: string;
  textEn: string;
  textAr: string;
  explanationAr: string;
}

export const WISDOM_QUOTES: WisdomQuote[] = [
  {
    id: 'q_learning_1',
    category: 'learning',
    authorEn: 'Nelson Mandela',
    authorAr: 'نيلسون مانديلا',
    textEn: 'Education is the most powerful weapon which you can use to change the world, because knowledge opens doors that no force can close.',
    textAr: 'التعليم هو أقوى سلاح يمكنك استخدامه لتغيير العالم، لأن المعرفة تفتح أبواباً لا تستطيع أي قوة إغلاقها.',
    explanationAr: 'لاحظ استخدام صيغة التفضيل "the most powerful" للتعبير عن الأهمية القصوى، وكلمة "weapon" هنا مجازية بمعنى أداة التغيير، وجملة "doors that no force can close" تعبير بلاغي رائع عن أثر العلم الدائم.',
  },
  {
    id: 'q_learning_2',
    category: 'learning',
    authorEn: 'Benjamin Franklin',
    authorAr: 'بنجامين فرانكلين',
    textEn: 'Tell me and I forget, teach me and I may remember, involve me and I learn. True understanding grows through steady daily practice.',
    textAr: 'أخبرني وسأنسى، علّمني وقد أتذكر، أشركني وسأتعلم؛ فالفهم الحقيقي ينمو بالممارسة اليومية المستمرة.',
    explanationAr: 'حكمة تعليمية شهيرة تعتمد على التدرّج بثلاثة أفعال أمر: Tell / teach / involve، وتعلّمنا أن الممارسة العملية (steady practice) هي سرّ ترسيخ اللغة.',
  },
  {
    id: 'q_life_1',
    category: 'life',
    authorEn: 'Marcus Aurelius',
    authorAr: 'ماركوس أوريليوس',
    textEn: 'You have power over your mind—not outside events. Realize this, and you will find strength even in the middle of uncertainty.',
    textAr: 'أنت تملك السيطرة على عقلك لا على الأحداث الخارجية؛ أدرك هذه الحقيقة وستجد القوة حتى في قلب عدم اليقين.',
    explanationAr: 'عبارة "have power over" تعني يملك السيطرة أو القدرة على التحكم في، وكلمة "uncertainty" اسم يعني الغموض أو عدم اليقين (مشتقة من certain بإضافة un- و -ty).',
  },
  {
    id: 'q_life_2',
    category: 'life',
    authorEn: 'Rumi',
    authorAr: 'جلال الدين الرومي',
    textEn: 'Yesterday I was clever, so I wanted to change the world. Today I am wise, so I am changing myself one habit at a time.',
    textAr: 'بالأمس كنت ذكياً فأردت أن أغيّر العالم، واليوم صرت حكيماً فأنا أغيّر نفسي عادةً تلو الأخرى.',
    explanationAr: 'الفرق بين clever (ذكي) وwise (حكيم) جوهري في الإنجليزية؛ كما أن تعبير "one habit at a time" يعني خطوة بخطوة أو عادةً بعد أخرى.',
  },
  {
    id: 'q_success_1',
    category: 'success',
    authorEn: 'Winston Churchill',
    authorAr: 'ونستون تشرشل',
    textEn: 'Success is not final, failure is not fatal: it is the courage to continue that counts when the road becomes steep and exhausting.',
    textAr: 'النجاح ليس نهاية المطاف والفشل ليس قاتلاً؛ بل الشجاعة على الاستمرار هي ما يُحسب حقاً عندما يصبح الطريق شاقاً ومرهقاً.',
    explanationAr: 'الفعل "counts" هنا لا يعني يَعُدّ، بل يعني "له قيمة وأهمية"، و"steep and exhausting" صفتان تصِفان صعوبة الطريق ومشقته.',
  },
  {
    id: 'q_success_2',
    category: 'success',
    authorEn: 'James Clear',
    authorAr: 'جيمس كلير',
    textEn: 'Every action you take is a vote for the type of person you wish to become. Small consistent improvements compound into remarkable results.',
    textAr: 'كل فعل تقوم به هو تصويت للشخص الذي تتمنى أن تصبحه؛ فالتحسينات الصغيرة المستمرة تتراكم لتصنع نتائج مذهلة.',
    explanationAr: 'الفعل "compound" هنا يعني يتراكم ويتضاعف أثره مع الوقت، وكلمة "remarkable" تعني لافت للنظر أو مذهل.',
  },
  {
    id: 'q_leadership_1',
    category: 'leadership',
    authorEn: 'John Quincy Adams',
    authorAr: 'جون كوينسي آدامز',
    textEn: 'If your actions inspire others to dream more, learn more, do more, and become more, then you are truly leading by example.',
    textAr: 'إذا كانت أفعالك تُلهم الآخرين ليحلموا أكثر ويتعلموا أكثر ويعملوا أكثر ويصبحوا أفضل، فأنت تقود بالقدوة حقاً.',
    explanationAr: 'التعبير "lead by example" من أشهر تعبيرات القيادة في بيئة العمل ويعني القيادة بالقدوة العملية لا بالكلام فقط.',
  },
  {
    id: 'q_leadership_2',
    category: 'leadership',
    authorEn: 'Simon Sinek',
    authorAr: 'سايمون سينك',
    textEn: 'Working hard for something we do not care about is called stress; working hard for something we love is called passion and purpose.',
    textAr: 'العمل الشاق من أجل شيء لا نهتم به يُسمّى ضغطاً، أما العمل الشاق من أجل شيء نحبه فيُسمّى شغفاً وغاية.',
    explanationAr: 'استخدم الكاتب أسلوب المقابلة بين "stress" (التوتر/الضغط) و"passion and purpose" (الشغف والهدف) لتوضيح أثر الدافع الداخلي.',
  },
  {
    id: 'q_learning_3',
    category: 'learning',
    authorEn: 'Seneca',
    authorAr: 'سينيكا',
    textEn: 'Luck is what happens when preparation meets opportunity. Keep preparing quietly, and you will be ready when your moment arrives.',
    textAr: 'الحظ هو ما يحدث عندما يلتقي الاستعداد بالفرصة؛ واصل الاستعداد بهدوء، وستكون جاهزاً حين تحين لحظتك.',
    explanationAr: 'تركيب "what happens when..." أسلوب بليغ للتعريف، وكلمة "preparation" اسم يعني الاستعداد والتحضير.',
  },
  {
    id: 'q_life_3',
    category: 'life',
    authorEn: 'Eleanor Roosevelt',
    authorAr: 'إليانور روزفلت',
    textEn: 'The future belongs to those who believe in the beauty of their dreams and take steady steps forward despite every doubt.',
    textAr: 'المستقبل ملكٌ لأولئك الذين يؤمنون بجمال أحلامهم ويخطون خطوات ثابتة إلى الأمام رغم كل الشكوك.',
    explanationAr: 'الفعل "belongs to" يعني ينتمي إلى أو يكون من نصيب، وتعبير "despite every doubt" يعني على الرغم من كل شك.',
  },
];
