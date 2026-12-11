import type { Level } from '@/features/onboarding/model';

export type ExpressionCategory = 'everyday' | 'work' | 'travel' | 'polite';

export interface ExpressionItem {
  id: string;
  phrase: string;
  level: Level;
  category: ExpressionCategory;
  meaningAr: string;
  literalAr: string;
  usageAr: string;
  usageEn: string;
  exampleEn: string;
  exampleAr: string;
}

export const EXPRESSIONS: ExpressionItem[] = [
  {
    id: 'exp_no_worries',
    phrase: 'No worries',
    level: 'A1',
    category: 'everyday',
    meaningAr: 'لا بأس / لا تقلق',
    literalAr: 'لا قلق',
    usageAr: 'تُقال لطمأنة شخص اعتذر عن خطأ بسيط أو لشكر شخص قال لك شكراً.',
    usageEn: 'Used to reassure someone who apologized or to reply casually to "Thank you".',
    exampleEn: 'Sorry I’m five minutes late! — No worries at all.',
    exampleAr: 'آسف لتأخري خمس دقائق! — لا بأس أبداً.',
  },
  {
    id: 'exp_sounds_good',
    phrase: 'Sounds good',
    level: 'A1',
    category: 'everyday',
    meaningAr: 'يبدو جيداً / موافق',
    literalAr: 'يبدو جيداً',
    usageAr: 'طريقة طبيعية وسريعة للموافقة على اقتراح أو موعد.',
    usageEn: 'A natural, friendly way to agree to a plan or suggestion.',
    exampleEn: 'Shall we study at 6 PM? — Sounds good!',
    exampleAr: 'هل ندرس الساعة 6 مساءً؟ — يبدو جيداً!',
  },
  {
    id: 'exp_excuse_me',
    phrase: 'Could you repeat that, please?',
    level: 'A1',
    category: 'polite',
    meaningAr: 'هل يمكنك إعادة ذلك من فضلك؟',
    literalAr: 'هل تستطيع تكرار ذلك؟',
    usageAr: 'عبارة مهذبة جداً عندما لا تسمع أو لا تفهم ما قيل لك.',
    usageEn: 'A polite request when you did not hear or understand someone.',
    exampleEn: 'Excuse me, could you repeat that, please? I missed the last word.',
    exampleAr: 'عفواً، هل يمكنك إعادة ذلك من فضلك؟ فاتتني الكلمة الأخيرة.',
  },
  {
    id: 'exp_get_in_touch',
    phrase: 'Get in touch',
    level: 'A2',
    category: 'work',
    meaningAr: 'يتواصل مع',
    literalAr: 'يدخل في لمس',
    usageAr: 'تُستخدم في العمل والحياة اليومية بمعنى الاتصال أو مراسلة شخص.',
    usageEn: 'Means to contact someone by phone, message, or email.',
    exampleEn: 'I’ll get in touch with you as soon as I have the details.',
    exampleAr: 'سأتواصل معك فور حصولي على التفاصيل.',
  },
  {
    id: 'exp_make_up_mind',
    phrase: 'Make up your mind',
    level: 'B1',
    category: 'everyday',
    meaningAr: 'تحسم قرارك / تقرر',
    literalAr: 'تصنع عقلك',
    usageAr: 'تُقال عندما يتردد شخص بين خيارين ويحتاج لاتخاذ قرار.',
    usageEn: 'Used when someone needs to decide between options.',
    exampleEn: 'We need to make up our minds before the flight prices rise.',
    exampleAr: 'علينا حسم قرارنا قبل ارتفاع أسعار الرحلات.',
  },
  {
    id: 'exp_on_the_same_page',
    phrase: 'On the same page',
    level: 'B2',
    category: 'work',
    meaningAr: 'متفقون / على نفس الفهم',
    literalAr: 'على نفس الصفحة',
    usageAr: 'تُستخدم في الاجتماعات للتأكد من أن الجميع يفهمون الخطة بنفس الطريقة.',
    usageEn: 'Means everyone shares the same understanding or agreement.',
    exampleEn: 'Let’s review the goals so we’re all on the same page.',
    exampleAr: 'لنراجع الأهداف حتى نكون جميعاً على نفس الفهم.',
  },
  {
    id: 'exp_call_it_a_day',
    phrase: 'Call it a day',
    level: 'B2',
    category: 'work',
    meaningAr: 'ينهي العمل لهذا اليوم',
    literalAr: 'يسميه يوماً',
    usageAr: 'تُقال عند التوقف عن العمل أو الدراسة بعد إنجاز ما يكفي لليوم.',
    usageEn: 'To stop working on something for the rest of the day.',
    exampleEn: 'We’ve reviewed thirty words—let’s call it a day!',
    exampleAr: 'راجعنا ثلاثين كلمة — لنكتفِ بهذا القدر اليوم!',
  },
  {
    id: 'exp_off_the_beaten_track',
    phrase: 'Off the beaten track',
    level: 'C1',
    category: 'travel',
    meaningAr: 'بعيد عن الأماكن السياحية المعتادة',
    literalAr: 'خارج المسار المطروق',
    usageAr: 'تُستخدم لوصف مكان هادئ أو فريد لا يزوره معظم السياح.',
    usageEn: 'Describes a quiet, unusual place far from main tourist areas.',
    exampleEn: 'We found a charming village off the beaten track.',
    exampleAr: 'وجدنا قرية ساحرة بعيدة عن المسارات السياحية المعتادة.',
  },
];
