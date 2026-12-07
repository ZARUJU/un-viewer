export const languages = {
  eng: { code: 'en', name: 'English' }, fra: { code: 'fr', name: 'Français' },
  spa: { code: 'es', name: 'Español' }, rus: { code: 'ru', name: 'Русский' },
  zho: { code: 'zh', name: '中文' }, ara: { code: 'ar', name: 'العربية' },
} as const;

export type Language = keyof typeof languages;
export const organs = {
  'general-assembly': 'General Assembly',
  'security-council': 'Security Council',
  'human-rights-council': 'Human Rights Council',
  'economic-and-social-council': 'Economic and Social Council',
  'environment-assembly': 'United Nations Environment Assembly',
  uncitral: 'United Nations Commission on International Trade Law',
} as const;
export type Organ = keyof typeof organs;
