import { useSettings, Lang } from '@/store/settingsStore';
import en, { Translations } from './en';
import ar from './ar';

const dict: Record<Lang, Translations> = { en, ar };
export const useT = (): Translations => dict[useSettings((s) => s.language)];
