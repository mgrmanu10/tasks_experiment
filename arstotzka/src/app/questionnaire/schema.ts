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

export const WEAR_GLASSES_OPTIONS = ['Yes', 'No'] as const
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
