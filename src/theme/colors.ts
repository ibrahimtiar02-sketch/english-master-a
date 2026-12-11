export interface ThemeColors {
  bg: string; surface: string; surfaceAlt: string; text: string; textMuted: string;
  primary: string; secondary: string; accent: string; success: string; warning: string;
  danger: string; border: string; onSecondary: string;
}
export const lightColors: ThemeColors = {
  bg: '#F5F7FC', surface: '#FFFFFF', surfaceAlt: '#EBEFFA', text: '#172033', textMuted: '#5B6478',
  primary: '#101B35', secondary: '#3867E8', accent: '#8B5CF6', success: '#16A36A', warning: '#F2A93B',
  danger: '#D64545', border: '#E1E6F3', onSecondary: '#FFFFFF',
};
export const darkColors: ThemeColors = {
  bg: '#0B1226', surface: '#141E3A', surfaceAlt: '#1C284A', text: '#EEF2FF', textMuted: '#9AA6C4',
  primary: '#EEF2FF', secondary: '#5C84F2', accent: '#A78BFA', success: '#2FBF86', warning: '#F2A93B',
  danger: '#EF6B6B', border: '#26335A', onSecondary: '#FFFFFF',
};
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
