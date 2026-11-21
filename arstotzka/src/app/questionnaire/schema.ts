import type { TranslationKey } from '@/lib/i18n'

export const MOTHER_LANGUAGE_OPTIONS = ['English', 'Spanish', 'German', 'French', 'Italian', 'Portuguese'] as const
export type MotherLanguage = typeof MOTHER_LANGUAGE_OPTIONS[number]

export const GENDER_OPTIONS = ['Male', 'Female'] as const
export type Gender = typeof GENDER_OPTIONS[number]

export const STUDIES_OPTIONS = [
  'Arts and Humanities (History, Philosophy, Art, Literature)',
  'Social and Behavioral Sciences (Psychology, Sociology, Politics)',
  'Business, Administration, and Law (Economics, Management, Law)',
  'Natural and Exact Sciences (Physics, Mathematics, Chemistry, Biology)',
  'Engineering, Technology, and Architecture',
  'Computer Science and Information Technology',
  'Health Sciences and Medicine (Medicine, Nursing, Pharmacy)',
  'Education and Teaching',
  'Agriculture, Forestry, and Veterinary',
  'Services, Tourism, and Hospitality',
  'Vocational Training / Trade School',
  'High School / Secondary Education',
  'Other',
  'None / Not Applicable',
] as const
export type Studies = typeof STUDIES_OPTIONS[number]

export const COMPUTER_USE_OPTIONS = ['Rarely', 'Occasionally', 'Sometimes', 'Frequently', 'Usually'] as const
export type ComputerUse = typeof COMPUTER_USE_OPTIONS[number]

export const DOMINANT_HAND_OPTIONS = ['Right', 'Left', 'Ambidextrous'] as const
export type DominantHand = typeof DOMINANT_HAND_OPTIONS[number]

// Glasses and contact lenses both matter to the eye tracker. Answers stored before
// 2026-11-19 say 'Yes' for glasses.
export const WEAR_GLASSES_OPTIONS = ['Glasses', 'Contact lenses', 'No'] as const
export type WearGlasses = typeof WEAR_GLASSES_OPTIONS[number]

export const DROWSINESS_OPTIONS = [
  'Not Drowsy',
  'Slightly Drowsy',
  'Moderately Drowsy',
  'Significantly Drowsy',
  'Extremely Drowsy',
] as const
export type Drowsiness = typeof DROWSINESS_OPTIONS[number]

export const HUNGER_OPTIONS = [
  'Not Hungry',
  'Slightly Hungry',
  'Moderately Hungry',
  'Significantly Hungry',
  'Extremely Hungry',
] as const
export type Hunger = typeof HUNGER_OPTIONS[number]

export const ACTIVITY_INTERVAL_OPTIONS = [
  '< 15 min',
  '15-30 min',
  '30-60 min',
  '1-2 hours',
  '2-3 hours',
  '>3 hours / never',
] as const
export type ActivityInterval = typeof ACTIVITY_INTERVAL_OPTIONS[number]

export const MOTHER_LANGUAGE_TRANSLATION_KEYS: Record<MotherLanguage, TranslationKey> = {
  English: 'questionnaireMotherLanguageEnglish',
  Spanish: 'questionnaireMotherLanguageSpanish',
  German: 'questionnaireMotherLanguageGerman',
  French: 'questionnaireMotherLanguageFrench',
  Italian: 'questionnaireMotherLanguageItalian',
  Portuguese: 'questionnaireMotherLanguagePortuguese',
}

export const GENDER_TRANSLATION_KEYS: Record<Gender, TranslationKey> = {
  Male: 'questionnaireGenderMale',
  Female: 'questionnaireGenderFemale',
}

export const STUDIES_TRANSLATION_KEYS: Record<Studies, TranslationKey> = {
  'Arts and Humanities (History, Philosophy, Art, Literature)': 'questionnaireStudiesArts',
  'Social and Behavioral Sciences (Psychology, Sociology, Politics)': 'questionnaireStudiesSocial',
  'Business, Administration, and Law (Economics, Management, Law)': 'questionnaireStudiesBusiness',
  'Natural and Exact Sciences (Physics, Mathematics, Chemistry, Biology)': 'questionnaireStudiesNatural',
  'Engineering, Technology, and Architecture': 'questionnaireStudiesEngineering',
  'Computer Science and Information Technology': 'questionnaireStudiesComputer',
  'Health Sciences and Medicine (Medicine, Nursing, Pharmacy)': 'questionnaireStudiesHealth',
  'Education and Teaching': 'questionnaireStudiesEducation',
  'Agriculture, Forestry, and Veterinary': 'questionnaireStudiesAgriculture',
  'Services, Tourism, and Hospitality': 'questionnaireStudiesServices',
  'Vocational Training / Trade School': 'questionnaireStudiesVocational',
  'High School / Secondary Education': 'questionnaireStudiesHighSchool',
  Other: 'questionnaireStudiesOther',
  'None / Not Applicable': 'questionnaireStudiesNone',
}

export const COMPUTER_USE_TRANSLATION_KEYS: Record<ComputerUse, TranslationKey> = {
  Rarely: 'questionnaireRarely',
  Occasionally: 'questionnaireOccasionally',
  Sometimes: 'questionnaireSometimes',
  Frequently: 'questionnaireFrequently',
  Usually: 'questionnaireUsually',
}

export const DOMINANT_HAND_TRANSLATION_KEYS: Record<DominantHand, TranslationKey> = {
  Right: 'questionnaireRight',
  Left: 'questionnaireLeft',
  Ambidextrous: 'questionnaireAmbidextrous',
}

export const WEAR_GLASSES_TRANSLATION_KEYS: Record<WearGlasses, TranslationKey> = {
  Glasses: 'questionnaireGlassesOption',
  'Contact lenses': 'questionnaireContactLenses',
  No: 'questionnaireNo',
}

export const DROWSINESS_TRANSLATION_KEYS: Record<Drowsiness, TranslationKey> = {
  'Not Drowsy': 'questionnaireNotDrowsy',
  'Slightly Drowsy': 'questionnaireSlightlyDrowsy',
  'Moderately Drowsy': 'questionnaireModeratelyDrowsy',
  'Significantly Drowsy': 'questionnaireSignificantlyDrowsy',
  'Extremely Drowsy': 'questionnaireExtremelyDrowsy',
}

export const HUNGER_TRANSLATION_KEYS: Record<Hunger, TranslationKey> = {
  'Not Hungry': 'questionnaireNotHungry',
  'Slightly Hungry': 'questionnaireSlightlyHungry',
  'Moderately Hungry': 'questionnaireModeratelyHungry',
  'Significantly Hungry': 'questionnaireSignificantlyHungry',
  'Extremely Hungry': 'questionnaireExtremelyHungry',
}

export const ACTIVITY_INTERVAL_TRANSLATION_KEYS: Record<ActivityInterval, TranslationKey> = {
  '< 15 min': 'questionnaireIntervalLess15',
  '15-30 min': 'questionnaireInterval15To30',
  '30-60 min': 'questionnaireInterval30To60',
  '1-2 hours': 'questionnaireInterval1To2',
  '2-3 hours': 'questionnaireInterval2To3',
  '>3 hours / never': 'questionnaireIntervalMore3',
}
