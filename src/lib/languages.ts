export const APP_LANGUAGES = ['English', 'Hindi', 'German', 'Spanish', 'French', 'Portuguese', 'Chinese'] as const

export const COMMON_LANGUAGES = [
  'English',
  'Hindi',
  'Urdu',
  'Bengali',
  'Tamil',
  'Telugu',
  'Punjabi',
  'Nepali',
  'Mandarin',
  'Spanish',
  'Portuguese',
  'French',
  'German',
  'Arabic',
  'Yoruba',
  'Vietnamese',
  'Filipino',
  'Turkish',
]

/** Languages offered in the translator, with the codes browsers use for speech. */
export const TRANSLATE_LANGUAGES = [
  { name: 'English', code: 'en-US' },
  { name: 'German', code: 'de-DE' },
  { name: 'French', code: 'fr-FR' },
  { name: 'Spanish', code: 'es-ES' },
  { name: 'Portuguese', code: 'pt-PT' },
  { name: 'Italian', code: 'it-IT' },
  { name: 'Dutch', code: 'nl-NL' },
  { name: 'Swedish', code: 'sv-SE' },
  { name: 'Polish', code: 'pl-PL' },
  { name: 'Turkish', code: 'tr-TR' },
  { name: 'Ukrainian', code: 'uk-UA' },
  { name: 'Arabic', code: 'ar-SA' },
  { name: 'Persian', code: 'fa-IR' },
  { name: 'Hindi', code: 'hi-IN' },
  { name: 'Urdu', code: 'ur-PK' },
  { name: 'Bengali', code: 'bn-BD' },
  { name: 'Nepali', code: 'ne-NP' },
  { name: 'Sinhala', code: 'si-LK' },
  { name: 'Tamil', code: 'ta-IN' },
  { name: 'Telugu', code: 'te-IN' },
  { name: 'Punjabi', code: 'pa-IN' },
  { name: 'Mandarin', code: 'zh-CN' },
  { name: 'Japanese', code: 'ja-JP' },
  { name: 'Korean', code: 'ko-KR' },
  { name: 'Vietnamese', code: 'vi-VN' },
  { name: 'Filipino', code: 'fil-PH' },
  { name: 'Indonesian', code: 'id-ID' },
  { name: 'Swahili', code: 'sw-KE' },
  { name: 'Yoruba', code: 'yo-NG' },
] as const

export function speechCode(language: string): string {
  return TRANSLATE_LANGUAGES.find((l) => l.name === language)?.code ?? 'en-US'
}

export const QUICK_PHRASES = [
  'How much does this cost?',
  'I need a doctor.',
  'I am vegetarian.',
  'Where is the nearest bus station?',
  'I need help.',
  'I do not understand this language.',
]
