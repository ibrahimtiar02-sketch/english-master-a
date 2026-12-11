import type { Level } from '@/features/onboarding/model';

export interface PronunciationDrill {
  id: string;
  level: Level;
  focusSound: string;
  phrase: string;
  phonetic: string;
  syllables: string;
  tipAr: string;
  tipEn: string;
  meaningAr: string;
}

export const PRONUNCIATION_DRILLS: PronunciationDrill[] = [
  {
    id: 'sp_p_vs_b',
    level: 'A1',
    focusSound: '/p/ vs /b/',
    phrase: 'Please pack a blue pen.',
    phonetic: '/pliːz pæk ə bluː pen/',
    syllables: 'Please · pack · a · blue · pen',
    tipAr: 'صوت /p/ يخرج مع نفخة هواء خفيفة من الشفتين دون اهتزاز الحنجرة، عكس صوت /b/.',
    tipEn: 'Release a light puff of air for /p/ without vibrating your vocal cords, unlike /b/.',
    meaningAr: 'من فضلك ضع قلماً أزرق في الحقيبة.',
  },
  {
    id: 'sp_th_voiceless',
    level: 'A1',
    focusSound: '/θ/ (th)',
    phrase: 'Thank you for three things.',
    phonetic: '/θæŋk juː fɔːr θriː θɪŋz/',
    syllables: 'Thank · you · for · three · things',
    tipAr: 'ضع طرف اللسان برفق بين الأسنان الأمامية لنطق th مثل حرف (ث) في العربية.',
    tipEn: 'Place your tongue tip gently between your front teeth for the voiceless /θ/ sound.',
    meaningAr: 'شكراً لك على ثلاثة أشياء.',
  },
  {
    id: 'sp_v_vs_f',
    level: 'A2',
    focusSound: '/v/ vs /f/',
    phrase: 'We visited five very fine villages.',
    phonetic: '/wiː ˈvɪz.ɪt.ɪd faɪv ˈver.i faɪn ˈvɪl.ɪdʒ.ɪz/',
    syllables: 'vis-it-ed · five · ver-y · vil-la-ges',
    tipAr: 'في صوت /v/ تلامس الأسنان العليا الشفة السفلى مع اهتزاز واضح في الحنجرة.',
    tipEn: 'Touch your upper teeth to your lower lip and vibrate your voice for /v/.',
    meaningAr: 'زرنا خمس قرى جميلة جداً.',
  },
  {
    id: 'sp_silent_letters',
    level: 'A2',
    focusSound: 'Silent letters',
    phrase: 'I knew it would take an hour.',
    phonetic: '/aɪ njuː ɪt wʊd teɪk ən ˈaʊ.ər/',
    syllables: 'I · knew · it · would · take · an · hour',
    tipAr: 'الحروف الصامتة لا تُنطق: k في knew، وl في would، وh في hour.',
    tipEn: 'Keep the silent letters quiet: k in "knew", l in "would", and h in "hour".',
    meaningAr: 'كنت أعلم أن الأمر سيستغرق ساعة.',
  },
  {
    id: 'sp_linking',
    level: 'B1',
    focusSound: 'Connected speech',
    phrase: 'Could you tell me what time it is?',
    phonetic: '/kʊdʒuː tel miː wʌt taɪm ɪt ɪz/',
    syllables: 'Could-you · tell me · what time · it is',
    tipAr: 'في الكلام الطبيعي يُدمج صوت d في could مع y في you ليصبح قريباً من /dʒ/.',
    tipEn: 'In natural speech, "could you" blends smoothly into a /dʒ/ sound.',
    meaningAr: 'هل يمكنك إخباري كم الساعة؟',
  },
  {
    id: 'sp_word_stress',
    level: 'B2',
    focusSound: 'Word stress',
    phrase: 'We need to present a clear report.',
    phonetic: '/wiː niːd tuː prɪˈzent ə klɪr rɪˈpɔːrt/',
    syllables: 'pre-SENT · re-PORT',
    tipAr: 'عندما تكون present فعلاً نضغط على المقطع الثاني (pre-SENT)، وعندما تكون اسماً نضغط على الأول (PRE-sent).',
    tipEn: 'As a verb, stress the second syllable (pre-SENT); as a noun, stress the first (PRE-sent).',
    meaningAr: 'نحتاج إلى تقديم تقرير واضح.',
  },
];
