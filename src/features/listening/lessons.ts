import type { Level } from '@/features/onboarding/model';
import type { GrammarQuestion } from '@/features/grammar/lessons';

export interface DialogueLine {
  speaker: string;
  en: string;
  ar: string;
  noteAr?: string;
}

export interface KeyPhraseNote {
  phrase: string;
  meaningAr: string;
  noteAr: string;
}

export interface ListeningLesson {
  id: string;
  level: Level;
  titleEn: string;
  titleAr: string;
  contextAr: string;
  contextEn: string;
  lines: DialogueLine[];
  keyPhrases?: KeyPhraseNote[];
  questions: GrammarQuestion[];
}

export const LISTENING_LESSONS: ListeningLesson[] = [
  {
    id: 'ls_cafe_order',
    level: 'A1',
    titleEn: 'At the Coffee Shop',
    titleAr: 'في المقهى',
    contextAr: 'حوار قصير لطلب مشروب وسؤال عن السعر.',
    contextEn: 'A short dialogue ordering a drink and asking the price.',
    lines: [
      {
        speaker: 'Barista',
        en: 'Good morning! What can I get for you today?',
        ar: 'صباح الخير! ماذا تحب أن تطلب اليوم؟',
        noteAr: 'عبارة "What can I get for you?" طريقة ودودة وشائعة يسأل بها الموظف عن طلبك.',
      },
      {
        speaker: 'Lina',
        en: 'Hi! Can I have a medium latte, please?',
        ar: 'مرحباً! هل يمكنني الحصول على لاتيه متوسط من فضلك؟',
        noteAr: '"Can I have..., please?" هي الصيغة الأكثر تهذيباً وسهولة لطلب الطعام أو الشراب.',
      },
      { speaker: 'Barista', en: 'Sure. Would you like it hot or iced?', ar: 'بالتأكيد. هل تفضلينه ساخناً أم مثلجاً؟' },
      { speaker: 'Lina', en: 'Hot, please. How much is it?', ar: 'ساخناً من فضلك. كم سعره؟' },
      { speaker: 'Barista', en: 'That will be four dollars.', ar: 'سيكون السعر أربعة دولارات.' },
    ],
    questions: [
      {
        id: 'ls_cafe_q1',
        promptEn: 'What size drink did Lina order?',
        promptAr: 'ما حجم المشروب الذي طلبته لينا؟',
        options: ['Small', 'Medium', 'Large', 'Extra large'],
        correctIndex: 1,
        explanationAr: 'قالت لينا: "Can I have a medium latte, please?"',
        explanationEn: 'Lina asked for a medium latte.',
      },
      {
        id: 'ls_cafe_q2',
        promptEn: 'How much does the latte cost?',
        promptAr: 'كم ثمن اللاتيه؟',
        options: ['Three dollars', 'Four dollars', 'Five dollars', 'Six dollars'],
        correctIndex: 1,
        explanationAr: 'أجاب الباريستا: "That will be four dollars."',
        explanationEn: 'The barista said it costs four dollars.',
      },
    ],
  },
  {
    id: 'ls_airport_checkin',
    level: 'A2',
    titleEn: 'Airport Check-in',
    titleAr: 'تسجيل الدخول في المطار',
    contextAr: 'محادثة عند مكتب الخطوط الجوية لتسليم الحقيبة واستلام بطاقة الصعود.',
    contextEn: 'Checking in luggage and getting a boarding pass at the airport.',
    lines: [
      { speaker: 'Agent', en: 'Good afternoon. May I see your passport and ticket?', ar: 'مساء الخير. هل يمكنني رؤية جواز سفرك وتذكرتك؟' },
      {
        speaker: 'Sami',
        en: 'Here you go. I have one suitcase to check in.',
        ar: 'تفضل. لدي حقيبة واحدة لتسليمها.',
        noteAr: 'تُقال "Here you go" عند مناولة شيء لشخص ما، وتعني "تفضل".',
      },
      { speaker: 'Agent', en: 'Thank you. Would you prefer a window or an aisle seat?', ar: 'شكراً. هل تفضل مقعداً بجانب النافذة أم الممر؟' },
      { speaker: 'Sami', en: 'A window seat, please.', ar: 'مقعد بجانب النافذة من فضلك.' },
      { speaker: 'Agent', en: 'All set! Your gate is B12, and boarding starts at 4:30.', ar: 'تم كل شيء! بوابتك هي B12، ويبدأ الصعود الساعة 4:30.' },
    ],
    questions: [
      {
        id: 'ls_air_q1',
        promptEn: 'Which seat did Sami choose?',
        promptAr: 'أي مقعد اختار سامي؟',
        options: ['Aisle seat', 'Window seat', 'Middle seat', 'Front seat'],
        correctIndex: 1,
        explanationAr: 'طلب سامي: "A window seat, please."',
        explanationEn: 'Sami requested a window seat.',
      },
      {
        id: 'ls_air_q2',
        promptEn: 'When does boarding start?',
        promptAr: 'متى يبدأ الصعود إلى الطائرة؟',
        options: ['4:00', '4:15', '4:30', '5:00'],
        correctIndex: 2,
        explanationAr: 'ذكر الموظف: "boarding starts at 4:30."',
        explanationEn: 'The agent stated boarding starts at 4:30.',
      },
    ],
  },
  {
    id: 'ls_job_interview_long',
    level: 'B1',
    titleEn: 'Job Interview (Long Dialogue)',
    titleAr: 'مقابلة عمل (محادثة طويلة)',
    contextAr: 'محادثة متكاملة من 10 أدوار في مقابلة توظيف مع شرح العبارات المهنية بالعربية.',
    contextEn: 'A 10-turn job interview covering background, strengths, teamwork, and questions.',
    lines: [
      {
        speaker: 'Interviewer',
        en: 'Good morning, Omar! Thank you for coming in today. Did you find our office easily?',
        ar: 'صباح الخير يا عمر! شكراً لحضورك اليوم. هل وجدت مكتبنا بسهولة؟',
        noteAr: 'يبدأ المحاور غالباً بسؤال لطيف لكسر الجليد (Ice-breaker) قبل الأسئلة الرسمية.',
      },
      {
        speaker: 'Omar',
        en: 'Good morning! Yes, the directions in your email were very clear. Thank you for inviting me.',
        ar: 'صباح الخير! نعم، كانت الاتجاهات في رسالتكم واضحة جداً. شكراً لدعوتي.',
      },
      {
        speaker: 'Interviewer',
        en: 'Great. To start off, could you tell me a little about your current role and background?',
        ar: 'رائع. لنبدأ، هل يمكنك إخباري قليلاً عن دورك الحالي وخلفيتك المهنية؟',
        noteAr: '"To start off" تعني "كبداية"، وهو تعبير طبيعي لافتتاح موضوع جديد.',
      },
      {
        speaker: 'Omar',
        en: 'Of course. For the past three years, I have worked as a customer support specialist, helping clients solve technical issues.',
        ar: 'بالتأكيد. خلال السنوات الثلاث الماضية، عملت أخصائي دعم عملاء، أساعد العملاء في حل المشكلات التقنية.',
        noteAr: 'استخدام المضارع التام (have worked) مع "For the past three years" يدل على خبرة بدأت في الماضي وما زالت مستمرة.',
      },
      {
        speaker: 'Interviewer',
        en: 'That sounds valuable. What would you say is your strongest skill in that role?',
        ar: 'هذا يبدو قيّماً. ما هي أقوى مهارة لديك في هذا الدور برأيك؟',
      },
      {
        speaker: 'Omar',
        en: 'I stay calm under pressure and listen carefully so I can explain complex solutions in simple terms.',
        ar: 'أبقى هادئاً تحت الضغط وأستمع بعناية حتى أتمكن من شرح الحلول المعقدة بعبارات بسيطة.',
        noteAr: '"In simple terms" تعني "بأسلوب بسيط وواضح"، وهي عبارة ممتازة في المقابلات.',
      },
      {
        speaker: 'Interviewer',
        en: 'We really value clear communication here. How do you handle tight deadlines when multiple tasks arrive at once?',
        ar: 'نحن نقدر التواصل الواضح هنا حقاً. كيف تتعامل مع المواعيد الضيقة عندما تصل عدة مهام معاً؟',
      },
      {
        speaker: 'Omar',
        en: 'I prioritize urgent requests first, update the client early, and coordinate with my teammates if backup is needed.',
        ar: 'أرتب الطلبات العاجلة أولاً، وأُطلع العميل مبكراً، وأنسّق مع زملائي إذا احتجت إلى مساندة.',
      },
      {
        speaker: 'Interviewer',
        en: 'Well said. Before we wrap up, do you have any questions for us?',
        ar: 'أحسنت القول. قبل أن نختم، هل لديك أي أسئلة لنا؟',
        noteAr: '"Before we wrap up" تعني "قبل أن ننهي/نختتم"، وهي شائعة جداً في نهاية الاجتماعات.',
      },
      {
        speaker: 'Omar',
        en: 'Yes, thank you. What does a successful first three months look like for someone in this position?',
        ar: 'نعم، شكراً لكم. كيف تبدو الأشهر الثلاثة الأولى الناجحة لمن يشغل هذه الوظيفة؟',
      },
    ],
    keyPhrases: [
      {
        phrase: 'To start off',
        meaningAr: 'كبداية / لنبدأ بـ',
        noteAr: 'تُستخدم لافتتاح السؤال الأول أو النقطة الأولى بسلاسة في الحوار.',
      },
      {
        phrase: 'In simple terms',
        meaningAr: 'بعبارات بسيطة / باختصار واضح',
        noteAr: 'تُظهر قدرتك على تبسيط الأفكار المعقدة للعملاء أو الزملاء.',
      },
      {
        phrase: 'Before we wrap up',
        meaningAr: 'قبل أن نختتم',
        noteAr: 'تعبير مهني أنيق للإشارة إلى قرب نهاية الاجتماع أو المقابلة.',
      },
    ],
    questions: [
      {
        id: 'ls_job_q1',
        promptEn: 'How long has Omar worked in customer support?',
        promptAr: 'منذ متى يعمل عمر في دعم العملاء؟',
        options: ['One year', 'Two years', 'Three years', 'Five years'],
        correctIndex: 2,
        explanationAr: 'قال عمر: "For the past three years, I have worked as a customer support specialist."',
        explanationEn: 'Omar stated he has worked in support for the past three years.',
      },
      {
        id: 'ls_job_q2',
        promptEn: 'What does Omar do first when multiple tasks arrive at once?',
        promptAr: 'ماذا يفعل عمر أولاً عند وصول عدة مهام معاً؟',
        options: ['Takes a long break', 'Prioritizes urgent requests', 'Ignores emails', 'Works alone silently'],
        correctIndex: 1,
        explanationAr: 'ذكر عمر أنه يرتب الأولويات للطلبات العاجلة أولاً (prioritize urgent requests).',
        explanationEn: 'He prioritizes urgent requests first.',
      },
      {
        id: 'ls_job_q3',
        promptEn: 'What does "wrap up" mean in this conversation?',
        promptAr: 'ماذا تعني عبارة "wrap up" في هذا الحوار؟',
        options: ['Start again', 'Finish or conclude', 'Write a letter', 'Ask for coffee'],
        correctIndex: 1,
        explanationAr: '"Wrap up" تعني إنهاء أو اختتام الاجتماع أو المقابلة.',
        explanationEn: '"Wrap up" means to finish or conclude a meeting.',
      },
    ],
  },
  {
    id: 'ls_doctor_visit_long',
    level: 'B2',
    titleEn: 'At the Clinic (Long Dialogue)',
    titleAr: 'في العيادة الطبية (محادثة طويلة)',
    contextAr: 'حوار طويل بين مريضة وطبيب حول الأعراض والتشخيص والنصائح مع شرح العبارات بالعربي.',
    contextEn: 'A 10-turn medical consultation describing symptoms, diagnosis, and recovery advice.',
    lines: [
      {
        speaker: 'Doctor',
        en: 'Hello, Sara. Come on in and have a seat. What brings you to the clinic today?',
        ar: 'مرحباً يا سارة. تفضلي بالدخول واجلسي. ما الذي أتى بك إلى العيادة اليوم؟',
        noteAr: '"What brings you here?" سؤال طبيعي ومهذب يستخدمه الأطباء بمعنى "مما تشكين اليوم؟".',
      },
      {
        speaker: 'Sara',
        en: 'Thanks, Doctor. I have had a sore throat and a mild fever since Monday evening.',
        ar: 'شكراً دكتور. أعاني من التهاب في الحلق وحمى خفيفة منذ مساء الاثنين.',
        noteAr: 'لاحظ استخدام "since Monday" (منذ يوم الاثنين) مع زمن المضارع التام لوصف حالة مستمرة.',
      },
      {
        speaker: 'Doctor',
        en: 'I see. Have you noticed any cough, headache, or body aches as well?',
        ar: 'فهمت. هل لاحظتِ أي سعال أو صداع أو آلام في الجسم أيضاً؟',
      },
      {
        speaker: 'Sara',
        en: 'Yes, a dry cough at night, and I have felt quite fatigued during the day.',
        ar: 'نعم، سعال جاف ليلاً، وقد شعرت بإرهاق شديد خلال النهار.',
        noteAr: '"Fatigued" كلمة رسمية وصحية أقوى من "tired" وتعني "منهك/متعب جداً".',
      },
      {
        speaker: 'Doctor',
        en: 'Let me check your temperature and listen to your breathing first. Please take a deep breath.',
        ar: 'دعيني أقيس حرارتك وأستمع إلى تنفسك أولاً. خذي نفساً عميقاً من فضلك.',
      },
      {
        speaker: 'Sara',
        en: 'Sure. Is it anything serious, Doctor?',
        ar: 'بالتأكيد. هل الأمر خطير يا دكتور؟',
      },
      {
        speaker: 'Doctor',
        en: 'Your lungs sound completely clear. It looks like a standard seasonal viral infection, nothing to worry about.',
        ar: 'رئتاكِ سليمتان تماماً. يبدو أنها عدوى فيروسية موسمية عادية، لا داعي للقلق.',
        noteAr: '"Nothing to worry about" عبارة مطمئنة تعني "لا يوجد ما يدعو للقلق".',
      },
      {
        speaker: 'Sara',
        en: 'That is a relief! Do I need antibiotics, or just rest?',
        ar: 'هذا مريح! هل أحتاج إلى مضادات حيوية أم مجرد راحة؟',
      },
      {
        speaker: 'Doctor',
        en: 'Antibiotics do not work on viruses. Stay hydrated, get plenty of sleep, and take lozenges for your throat.',
        ar: 'المضادات الحيوية لا تعمل مع الفيروسات. حافظي على شرب السوائل، وخذي قسطاً وافراً من النوم، واستخدمي أقراص استحلاب للحلق.',
        noteAr: '"Stay hydrated" تعني "حافظ على ترطيب جسمك بشرب الماء والسوائل".',
      },
      {
        speaker: 'Sara',
        en: 'Got it. Should I come back if the fever lasts more than three days?',
        ar: 'فهمت. هل يجب أن أعود إذا استمرت الحمى أكثر من ثلاثة أيام؟',
      },
      {
        speaker: 'Doctor',
        en: 'Yes, definitely give us a call if your symptoms worsen or do not improve by Friday.',
        ar: 'نعم، اتصلي بنا بالتأكيد إذا ساءت الأعراض أو لم تتحسن بحلول يوم الجمعة.',
      },
    ],
    keyPhrases: [
      {
        phrase: 'What brings you here?',
        meaningAr: 'ما الذي أتى بك إلى هنا؟ / مما تشكو؟',
        noteAr: 'سؤال افتتاحي مهذب في العيادات والمكاتب.',
      },
      {
        phrase: 'Stay hydrated',
        meaningAr: 'حافظ على شرب الماء والسوائل',
        noteAr: 'تعبير صحي شائع جداً في الإنجليزية المعاصرة.',
      },
      {
        phrase: 'That is a relief',
        meaningAr: 'هذا يبعث على الارتياح',
        noteAr: 'تُقال فور سماع خبر مطمئن يزيل القلق.',
      },
    ],
    questions: [
      {
        id: 'ls_doc_q1',
        promptEn: 'When did Sara’s symptoms start?',
        promptAr: 'متى بدأت الأعراض لدى سارة؟',
        options: ['Sunday morning', 'Monday evening', 'Wednesday afternoon', 'Friday night'],
        correctIndex: 1,
        explanationAr: 'قالت سارة: "since Monday evening".',
        explanationEn: 'Sara said her symptoms started on Monday evening.',
      },
      {
        id: 'ls_doc_q2',
        promptEn: 'Why did the doctor NOT prescribe antibiotics?',
        promptAr: 'لماذا لم يصف الطبيب مضادات حيوية؟',
        options: [
          'They are out of stock',
          'Antibiotics do not work on viruses',
          'Sara prefers surgery',
          'The clinic is closing',
        ],
        correctIndex: 1,
        explanationAr: 'أوضح الطبيب أن المضادات الحيوية لا تعالج الفيروسات.',
        explanationEn: 'The doctor explained that antibiotics do not work on viruses.',
      },
      {
        id: 'ls_doc_q3',
        promptEn: 'When should Sara contact the clinic again?',
        promptAr: 'متى ينبغي لسارة التواصل مع العيادة مجدداً؟',
        options: ['Every hour', 'If symptoms worsen or do not improve by Friday', 'Next month', 'Never'],
        correctIndex: 1,
        explanationAr: 'طلب الطبيب الاتصال إذا ساءت الأعراض أو لم تتحسن بحلول الجمعة.',
        explanationEn: 'She should call if symptoms worsen or do not improve by Friday.',
      },
    ],
  },
  {
    id: 'ls_partnership_c1_long',
    level: 'C1',
    titleEn: 'Negotiating a Partnership (Long C1)',
    titleAr: 'التفاوض على شراكة عمل (محادثة متقدمة)',
    contextAr: 'محادثة عمل متقدمة من 10 أدوار حول التفاوض والحلول الوسط مع تحليل التعبيرات الدبلوماسية بالعربي.',
    contextEn: 'A 10-turn C1 business negotiation balancing timelines, deliverables, and mutual concessions.',
    lines: [
      {
        speaker: 'Nadia',
        en: 'Thank you for making time today, Tariq. Before we dive into numbers, let us align on our shared objective.',
        ar: 'شكراً لتفريغ وقتك اليوم يا طارق. قبل أن نخوض في الأرقام، لنتفق على هدفنا المشترك.',
        noteAr: '"Dive into" تعني "نبدأ مباشرة في التفاصيل"، و"align on" تعني "نتفق على رؤية موحدة".',
      },
      {
        speaker: 'Tariq',
        en: 'Agreed. Our priority is launching the regional training platform before the fourth quarter without compromising quality.',
        ar: 'متفقون. أولويتنا هي إطلاق منصة التدريب الإقليمية قبل الربع الرابع دون المساس بالجودة.',
      },
      {
        speaker: 'Nadia',
        en: 'That timeline is feasible, albeit ambitious. To meet it, we would need final content approval by the fifteenth.',
        ar: 'هذا الجدول الزمني ممكن التنفيذ، وإن كان طموحاً. ولتحقيقه، سنحتاج إلى اعتماد المحتوى النهائي بحلول الخامس عشر.',
        noteAr: '"Albeit" أداة ربط متقدمة (C1) تعني "وإن كان / على الرغم من" وتُضفي رصانة على الكلام.',
      },
      {
        speaker: 'Tariq',
        en: 'The fifteenth is tight for our legal team. Could we meet halfway and aim for the twentieth instead?',
        ar: 'الخامس عشر موعد ضيق لفريقنا القانوني. هل يمكننا الالتقاء في منتصف الطريق واستهداف العشرين بدلاً من ذلك؟',
        noteAr: '"Meet halfway" تعبير اصطلاحي شهير يعني "الوصول إلى حل وسط يرضي الطرفين".',
      },
      {
        speaker: 'Nadia',
        en: 'If we move approval to the twentieth, we could phase the release—launching core modules first and adding extras two weeks later.',
        ar: 'إذا أجّلنا الاعتماد إلى العشرين، يمكننا تقسيم الإطلاق على مراحل: إطلاق الوحدات الأساسية أولاً ثم الإضافات بعد أسبوعين.',
      },
      {
        speaker: 'Tariq',
        en: 'That is a pragmatic compromise. It protects the launch date while giving our reviewers sufficient breathing room.',
        ar: 'هذا حل وسط عملي. إنه يحمي موعد الإطلاق ويمنح مراجعينا مساحة كافية للتنفس.',
        noteAr: '"Breathing room" تعبير مجازي يعني "متسعاً من الوقت أو المرونة لتخفيف الضغط".',
      },
      {
        speaker: 'Nadia',
        en: 'Glad we see eye to eye on that. Regarding support, our package covers twenty-four-hour response times.',
        ar: 'يسعدني أننا نتفق على ذلك. أما بخصوص الدعم، فباقتنا تغطي الاستجابة خلال أربع وعشرين ساعة.',
        noteAr: '"See eye to eye" تعني "نتفق تماماً في الرأي".',
      },
      {
        speaker: 'Tariq',
        en: 'During the first launch week, however, could we expedite critical tickets within four hours?',
        ar: 'خلال أسبوع الإطلاق الأول، هل يمكننا تسريع البلاغات الحرجة خلال أربع ساعات؟',
      },
      {
        speaker: 'Nadia',
        en: 'Yes, we can accommodate that for launch week at no additional fee as a gesture of goodwill.',
        ar: 'نعم، يمكننا استيعاب ذلك لأسبوع الإطلاق دون رسوم إضافية كبادرة حسن نية.',
        noteAr: '"Gesture of goodwill" عبارة دبلوماسية راقية تعني "مبادرة حسن نية لتعزيز الثقة".',
      },
      {
        speaker: 'Tariq',
        en: 'We truly appreciate that flexibility. I will send the amended draft this afternoon so we can finalize tomorrow.',
        ar: 'نقدر هذه المرونة حقاً. سأرسل المسودة المعدلة بعد ظهر اليوم لننهي الاتفاق غداً.',
      },
    ],
    keyPhrases: [
      {
        phrase: 'Meet halfway',
        meaningAr: 'نتوصل لحل وسط',
        noteAr: 'من أهم عبارات التفاوض المهني عندما يتنازل كل طرف قليلاً.',
      },
      {
        phrase: 'See eye to eye',
        meaningAr: 'نتفق تماماً في الرأي',
        noteAr: 'تُستخدم للتأكيد على التوافق بعد نقاش.',
      },
      {
        phrase: 'Gesture of goodwill',
        meaningAr: 'بادرة حسن نية',
        noteAr: 'تُقال عند تقديم ميزة إضافية مجاناً لبناء علاقة طويلة الأمد.',
      },
    ],
    questions: [
      {
        id: 'ls_c1_q1',
        promptEn: 'What compromise did Nadia suggest when Tariq asked to move approval to the 20th?',
        promptAr: 'ما الحل الوسط الذي اقترحته نادية عندما طلب طارق تأجيل الاعتماد لليوم العشرين؟',
        options: [
          'Cancel the project',
          'Phase the release (core modules first, extras later)',
          'Double the budget',
          'Skip legal review',
        ],
        correctIndex: 1,
        explanationAr: 'اقترحت نادية إطلاق الوحدات الأساسية أولاً ثم الإضافات بعد أسبوعين (phase the release).',
        explanationEn: 'She suggested phasing the release with core modules first.',
      },
      {
        id: 'ls_c1_q2',
        promptEn: 'What does "see eye to eye" mean?',
        promptAr: 'ماذا يعني تعبير "see eye to eye"؟',
        options: ['Disagree strongly', 'Agree completely', 'Meet in person', 'Check eyesight'],
        correctIndex: 1,
        explanationAr: 'يعني التوافق التام في الرأي أو النظرة.',
        explanationEn: 'It means to agree completely on a matter.',
      },
      {
        id: 'ls_c1_q3',
        promptEn: 'How did Nadia respond to the 4-hour launch-week support request?',
        promptAr: 'كيف استجابت نادية لطلب الدعم خلال 4 ساعات في أسبوع الإطلاق؟',
        options: [
          'Refused politely',
          'Accepted at no extra fee as a gesture of goodwill',
          'Asked for triple payment',
          'Delayed until next year',
        ],
        correctIndex: 1,
        explanationAr: 'وافقت دون رسوم إضافية كبادرة حسن نية (gesture of goodwill).',
        explanationEn: 'She agreed at no additional fee as a gesture of goodwill.',
      },
    ],
  },
  {
    id: 'ls_airport_travel_a2_long',
    level: 'A2',
    titleEn: 'Airport Check-in & Boarding (Long)',
    titleAr: 'في المطار وإجراءات السفر (محادثة طويلة)',
    contextAr: 'محادثة طويلة من 10 جمل عند مكتب تسجيل الأمتعة في المطار مع شرح عربي لكل خطوة.',
    contextEn: 'A 10-turn airport check-in dialogue covering luggage, seat selection, and boarding gate directions.',
    lines: [
      {
        speaker: 'Agent',
        en: 'Good morning! May I see your passport and booking confirmation, please?',
        ar: 'صباح الخير! هل يمكنني رؤية جواز سفرك وتأكيد الحجز من فضلك؟',
        noteAr: '"May I see...?" صيغة مهذبة جداً لطلب المستندات في المطار أو الجهات الرسمية.',
      },
      {
        speaker: 'Youssef',
        en: 'Good morning. Here is my passport. I am flying to Istanbul today.',
        ar: 'صباح الخير. تفضل جواز سفري. أنا مسافر إلى إسطنبول اليوم.',
        noteAr: 'نستخدم المضارع المستمر "I am flying" للحديث عن رحلة سفر مؤكدة ومجدولة.',
      },
      {
        speaker: 'Agent',
        en: 'Thank you, Mr. Youssef. Are you checking in any bags today?',
        ar: 'شكراً لك سيد يوسف. هل ستسجّل أي حقائب للشحن اليوم؟',
        noteAr: 'الفعل "check in (a bag)" يعني تسليم الحقيبة للشحن في الطائرة، عكس "carry-on" (حقيبة اليد).',
      },
      {
        speaker: 'Youssef',
        en: 'Yes, just this one suitcase. I also have a small backpack to carry on.',
        ar: 'نعم، هذه الحقيبة الكبيرة فقط. ولدي أيضاً حقيبة ظهر صغيرة سأحملها معي.',
        noteAr: '"carry on" كفعل أو صفة تعني حمل الحقيبة داخل مقصورة الطائرة.',
      },
      {
        speaker: 'Agent',
        en: 'Please place your suitcase on the scale. Great, it weighs nineteen kilograms—well within the limit.',
        ar: 'من فضلك ضع حقيبتك على الميزان. ممتاز، وزنها 19 كيلوغراماً وهو ضمن الحد المسموح تماماً.',
        noteAr: 'عبارة "within the limit" تعني ضمن الحد المسموح دون وزن زائد.',
      },
      {
        speaker: 'Youssef',
        en: 'That is a relief! By the way, is a window seat still available?',
        ar: 'هذا مريح! بالمناسبة، هل ما زال هناك مقعد بجانب النافذة متاحاً؟',
        noteAr: '"That is a relief!" تعبير طبيعي يُقال عند زوال القلق (يا للراحة!).',
      },
      {
        speaker: 'Agent',
        en: 'Let me check. Yes, I can put you in seat 14A, right by the window.',
        ar: 'دعني أتحقق. نعم، يمكنني وضعك في المقعد 14A بجانب النافذة مباشرة.',
        noteAr: '"Let me check" عبارة شائعة يستخدمها الموظفون أثناء البحث في النظام.',
      },
      {
        speaker: 'Youssef',
        en: 'Perfect, thank you so much. Which gate does the flight leave from?',
        ar: 'ممتاز، شكراً جزيلاً. من أي بوابة ستغادر الرحلة؟',
        noteAr: 'كلمة "gate" تعني بوابة الصعود للطائرة.',
      },
      {
        speaker: 'Agent',
        en: 'It departs from Gate 12. Boarding starts at 10:15, so please be there thirty minutes earlier.',
        ar: 'تغادر من البوابة 12. يبدأ الصعود الساعة 10:15، لذا يرجى التواجد هناك قبلها بنصف ساعة.',
        noteAr: 'الفعل "depart" رسمي ويعني يغادر/تقلع الطائرة، و"boarding" هو وقت صعود الركاب.',
      },
      {
        speaker: 'Youssef',
        en: 'Got it. Thanks for your help, and have a pleasant day!',
        ar: 'فهمت. شكراً لمساعدتك، وأتمنى لك يوماً لطيفاً!',
        noteAr: '"Got it" طريقة ودودة ومختصرة لتأكيد الفهم (فهمت/وصلت الفكرة).',
      },
    ],
    keyPhrases: [
      {
        phrase: 'Are you checking in any bags?',
        meaningAr: 'هل لديك حقائب للشحن؟',
        noteAr: 'السؤال الأساسي عند كاونتر المطار.',
      },
      {
        phrase: 'Well within the limit',
        meaningAr: 'ضمن الحد المسموح به تماماً',
        noteAr: 'إضافة well قبل within تعني بأريحية ودون اقتراب من الحد الأقصى.',
      },
      {
        phrase: 'Boarding starts at...',
        meaningAr: 'يبدأ الصعود إلى الطائرة في الساعة...',
        noteAr: 'تُستخدم لمتابعة موعد فتح بوابة الطائرة.',
      },
    ],
    questions: [
      {
        id: 'ls_air_q1',
        promptEn: 'How much did Youssef’s suitcase weigh?',
        promptAr: 'كم كان وزن حقيبة يوسف؟',
        options: ['14 kg', '19 kg', '23 kg', '30 kg'],
        correctIndex: 1,
        explanationAr: 'ذكر الموظف أن الحقيبة تزن 19 كيلوغراماً (nineteen kilograms).',
        explanationEn: 'The agent stated the suitcase weighs 19 kilograms.',
      },
      {
        id: 'ls_air_q2',
        promptEn: 'Which gate does the flight depart from?',
        promptAr: 'من أي بوابة تقلع الرحلة؟',
        options: ['Gate 10', 'Gate 12', 'Gate 14', 'Gate 15'],
        correctIndex: 1,
        explanationAr: 'تقلع الرحلة من البوابة 12 (Gate 12).',
        explanationEn: 'The agent said it departs from Gate 12.',
      },
    ],
  },
  {
    id: 'ls_restaurant_b1_long',
    level: 'B1',
    titleEn: 'Resolving a Restaurant Order (Long)',
    titleAr: 'حل مشكلة طلب في المطعم (محادثة طويلة)',
    contextAr: 'محادثة متوسطة طويلة من 10 جمل للتعامل بلباقة مع خطأ في الطلب وطلب الفاتورة.',
    contextEn: 'A 10-turn restaurant dialogue handling an incorrect order politely and asking for the check.',
    lines: [
      {
        speaker: 'Waiter',
        en: 'Good evening! Welcome to Olive Garden. Have you had a chance to look at the menu?',
        ar: 'مساء الخير! أهلاً بكم في مطعم أوليف جاردن. هل أتيحت لكم الفرصة للاطلاع على القائمة؟',
        noteAr: '"Have you had a chance to...?" سؤال مهذب أكثر طبيعية من "Did you look at...?".',
      },
      {
        speaker: 'Nadia',
        en: 'Yes, thank you. Could I have the grilled salmon with steamed vegetables, please?',
        ar: 'نعم، شكراً لك. هل يمكنني طلب السلمون المشوي مع الخضار المطهوة على البخار من فضلك؟',
        noteAr: '"grilled" تعني مشوي، و"steamed" تعني مطهو على البخار.',
      },
      {
        speaker: 'Waiter',
        en: 'Certainly. Would you like any starter or soup before the main course?',
        ar: 'بالتأكيد. هل تودين أي مقبلات أو حساء قبل الطبق الرئيسي؟',
        noteAr: '"starter" (بريطاني) أو "appetizer" (أمريكي) تعني المقبلات، و"main course" الطبق الرئيسي.',
      },
      {
        speaker: 'Nadia',
        en: 'Just a bottle of sparkling water, please. Also, I have a nut allergy, so please make sure there are no nuts.',
        ar: 'فقط زجاجة مياه غازية من فضلك. أيضاً، لدي حساسية من المكسرات، لذا يرجى التأكد من خلو الطبق منها.',
        noteAr: '"I have a ... allergy" تعبير مهم جداً في السفر للإبلاغ عن الحساسية الغذائية.',
      },
      {
        speaker: 'Waiter',
        en: 'Of course, I will inform the chef right away. Your meal will be ready in fifteen minutes.',
        ar: 'بالطبع، سأبلغ الطاهي فوراً. ستكون وجبتك جاهزة خلال خمس عشرة دقيقة.',
        noteAr: '"right away" تعني فوراً أو حالاً.',
      },
      {
        speaker: 'Nadia',
        en: 'Excuse me—I ordered the grilled salmon, but this looks like fried chicken.',
        ar: 'عفواً — لقد طلبت السلمون المشوي، لكن هذا يبدو وكأنه دجاج مقلي.',
        noteAr: 'لبدء شكوى مهذبة في المطعم نبدأ بـ "Excuse me" ثم نوضح الفرق بهدوء.',
      },
      {
        speaker: 'Waiter',
        en: 'I am terribly sorry about that! There must have been a mix-up in the kitchen. Let me replace it immediately.',
        ar: 'أنا آسف للغاية على ذلك! لا بد أنه حدث التباس في المطبخ. دعيني أستبدله فوراً.',
        noteAr: '"mix-up" اسم يعني التباساً أو خلطاً غير مقصود بين الطلبات.',
      },
      {
        speaker: 'Nadia',
        en: 'Thank you for handling it so quickly. I appreciate your help.',
        ar: 'شكراً لتعاملك مع الأمر بهذه السرعة. أقدّر مساعدتك.',
        noteAr: '"I appreciate..." عبارة راقية للتعبير عن التقدير والشكر.',
      },
      {
        speaker: 'Waiter',
        en: 'Here is your grilled salmon, completely nut-free. We also took the water off your bill as an apology.',
        ar: 'تفضلي السلمون المشوي، خالٍ تماماً من المكسرات. كما حذفنا سعر المياه من الفاتورة كاعتذار.',
        noteAr: '"took ... off your bill" تعني خصم الصنف من الفاتورة.',
      },
      {
        speaker: 'Nadia',
        en: 'That is very kind of you. Could I pay by card whenever you are ready?',
        ar: 'هذا لطف كبير منك. هل يمكنني الدفع بالبطاقة عندما تكون جاهزاً؟',
        noteAr: '"whenever you are ready" تضيف لباقة ولطفاً عند طلب الدفع أو الفاتورة.',
      },
    ],
    keyPhrases: [
      {
        phrase: 'I have a nut allergy',
        meaningAr: 'لدي حساسية من المكسرات',
        noteAr: 'جملة أساسية للسلامة الغذائية في المطاعم.',
      },
      {
        phrase: 'There must have been a mix-up',
        meaningAr: 'لا بد أنه حدث التباس أو خلط',
        noteAr: 'استنتاج مهذب في الماضي باستخدام must have + P.P.',
      },
      {
        phrase: 'Take something off the bill',
        meaningAr: 'حذف/خصم شيء من الفاتورة',
        noteAr: 'تعبير شائع عند تقديم تعويض أو خصم للزبون.',
      },
    ],
    questions: [
      {
        id: 'ls_rest_q1',
        promptEn: 'What dietary requirement did Nadia mention?',
        promptAr: 'ما الشرط الغذائي الذي ذكرته نادية؟',
        options: ['No sugar', 'Nut allergy', 'Vegetarian only', 'No salt'],
        correctIndex: 1,
        explanationAr: 'ذكرت نادية أن لديها حساسية من المكسرات (nut allergy).',
        explanationEn: 'Nadia mentioned she has a nut allergy.',
      },
      {
        id: 'ls_rest_q2',
        promptEn: 'How did the restaurant apologize for the mix-up?',
        promptAr: 'كيف اعتذر المطعم عن الخطأ في الطلب؟',
        options: ['Free dessert', 'Took the water off the bill', '50% discount', 'Free coffee'],
        correctIndex: 1,
        explanationAr: 'حذف النادل سعر المياه من الفاتورة (took the water off your bill).',
        explanationEn: 'They removed the water from her bill.',
      },
    ],
  },
];
