import type { WritingPrompt } from './prompts';

export interface WritingEvaluation {
  wordCount: number;
  sentenceCount: number;
  matchedKeywords: string[];
  score: number; // 0..100
  xpEarned: number;
  feedbackAr: string[];
  feedbackEn: string[];
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function evaluateWriting(text: string, prompt: WritingPrompt): WritingEvaluation {
  const trimmed = text.trim();
  const wordCount = countWords(trimmed);
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const sentenceCount = sentences.length;
  const lower = trimmed.toLowerCase();

  const matchedKeywords = prompt.suggestedWords.filter((kw) => lower.includes(kw.toLowerCase()));

  let score = 0;
  const feedbackAr: string[] = [];
  const feedbackEn: string[] = [];

  // Length score (up to 45 pts)
  const lengthRatio = Math.min(1, wordCount / Math.max(1, prompt.minWords));
  score += Math.round(lengthRatio * 45);
  if (wordCount < prompt.minWords) {
    feedbackAr.push(`• حاول كتابة ${prompt.minWords} كلمة على الأقل (كتبت ${wordCount} كلمة).`);
    feedbackEn.push(`• Try reaching at least ${prompt.minWords} words (you wrote ${wordCount}).`);
  } else {
    feedbackAr.push(`• طول الفقرة ممتاز (${wordCount} كلمة).`);
    feedbackEn.push(`• Great length (${wordCount} words).`);
  }

  // Structure & punctuation (up to 25 pts)
  const startsUpper = /^[A-Z]/.test(trimmed);
  const endsPunct = /[.!?]$/.test(trimmed);
  if (startsUpper) score += 10;
  else {
    feedbackAr.push('• ابدأ الجملة الأولى بحرف كبير (Capital letter).');
    feedbackEn.push('• Start your first sentence with a capital letter.');
  }
  if (endsPunct) score += 10;
  else {
    feedbackAr.push('• اختم فقرتك بنقطة أو علامة ترقيم مناسبة.');
    feedbackEn.push('• End your paragraph with proper punctuation.');
  }
  if (sentenceCount >= 2) score += 5;

  // Suggested vocabulary usage (up to 30 pts)
  const kwRatio = prompt.suggestedWords.length > 0
    ? matchedKeywords.length / prompt.suggestedWords.length
    : 1;
  score += Math.round(kwRatio * 30);
  if (matchedKeywords.length > 0) {
    feedbackAr.push(`• استخدمت ${matchedKeywords.length} من الكلمات المقترحة: ${matchedKeywords.join(', ')}.`);
    feedbackEn.push(`• Used ${matchedKeywords.length} suggested words: ${matchedKeywords.join(', ')}.`);
  } else {
    feedbackAr.push(`• جرّب تضمين بعض الكلمات المقترحة مثل: ${prompt.suggestedWords.slice(0, 2).join(', ')}.`);
    feedbackEn.push(`• Try including suggested words like: ${prompt.suggestedWords.slice(0, 2).join(', ')}.`);
  }

  const finalScore = Math.max(0, Math.min(100, score));
  const xpEarned = finalScore >= 70 ? 25 : finalScore >= 40 ? 15 : 10;

  return {
    wordCount,
    sentenceCount,
    matchedKeywords,
    score: finalScore,
    xpEarned,
    feedbackAr,
    feedbackEn,
  };
}
