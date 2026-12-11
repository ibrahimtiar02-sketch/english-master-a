import type { Level } from '@/features/onboarding/model';

export interface WritingPrompt {
  id: string;
  level: Level;
  titleAr: string;
  titleEn: string;
  promptAr: string;
  promptEn: string;
  minWords: number;
  suggestedWords: string[];
  sampleEn: string;
}

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'wr_introduce_yourself',
    level: 'A1',
    titleAr: 'عرّف بنفسك',
    titleEn: 'Introduce Yourself',
    promptAr: 'اكتب فقرة قصيرة عن اسمك ومدينتك وعملك أو دراستك، ولماذا تتعلم الإنجليزية.',
    promptEn: 'Write a short paragraph about your name, city, job or studies, and why you learn English.',
    minWords: 20,
    suggestedWords: ['name', 'live', 'learn', 'every day'],
    sampleEn: 'My name is Tariq and I live in Port Sudan. I work as an engineer. I learn English every day because it helps me at work.',
  },
  {
    id: 'wr_daily_routine',
    level: 'A2',
    titleAr: 'روتينك اليومي',
    titleEn: 'Your Daily Routine',
    promptAr: 'صف يومك المعتاد من الصباح حتى المساء باستخدام المضارع البسيط.',
    promptEn: 'Describe your usual day from morning to evening using the Present Simple.',
    minWords: 30,
    suggestedWords: ['morning', 'usually', 'then', 'evening'],
    sampleEn: 'Every morning I wake up at six and drink coffee. Usually I start work at eight. In the evening, I read a book and practice English.',
  },
  {
    id: 'wr_polite_email',
    level: 'B1',
    titleAr: 'بريد عمل مهذّب',
    titleEn: 'A Polite Work Email',
    promptAr: 'اكتب بريداً إلكترونياً قصيراً لزميلك لتأجيل اجتماع الغد واقتراح موعد بديل.',
    promptEn: 'Write a short email to a colleague to reschedule tomorrow’s meeting and suggest a new time.',
    minWords: 35,
    suggestedWords: ['schedule', 'reschedule', 'available', 'thank you'],
    sampleEn: 'Hi Nadia, I need to check my schedule for tomorrow. Could we reschedule our meeting to Thursday morning? Please let me know if you are available. Thank you!',
  },
  {
    id: 'wr_opinion_remote',
    level: 'B2',
    titleAr: 'رأي: العمل عن بُعد',
    titleEn: 'Opinion: Remote Work',
    promptAr: 'اكتب فقرة تناقش فيها ميزة واحدة وتحدياً واحداً للعمل أو الدراسة عن بُعد.',
    promptEn: 'Write a paragraph discussing one advantage and one challenge of working or studying remotely.',
    minWords: 45,
    suggestedWords: ['flexible', 'on the other hand', 'consequently', 'efficient'],
    sampleEn: 'Remote work offers a flexible schedule and saves commuting time. On the other hand, staying focused at home can be an obstacle. Consequently, setting a clear routine makes it much more efficient.',
  },
];
