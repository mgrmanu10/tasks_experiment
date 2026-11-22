/**
 * The mental-effort rating asked after each verdict: the 9-point rating scale of Paas
 * (1992). The answer is an integer from 1 ("very, very low mental effort") to 9 ("very,
 * very high mental effort"), and each of the nine points has its own verbal label.
 *
 * The window that asks for the rating and the server that stores it both read the scale
 * from here, so neither can accept what the other refuses.
 */

export const MENTAL_EFFORT_MIN = 1
export const MENTAL_EFFORT_MAX = 9

/** The nine points of the scale, in order. */
export const MENTAL_EFFORT_POINTS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const

type MentalEffortPoint = typeof MENTAL_EFFORT_POINTS[number]

/** The translation key of the label of each point. */
export type MentalEffortLabelKey = `mentalEffortLabel${MentalEffortPoint}`

/** True for an answer on the scale: an integer from 1 to 9. */
export function isMentalEffort(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= MENTAL_EFFORT_MIN && value <= MENTAL_EFFORT_MAX
}

export type TypedMentalEffort =
  | { rating: number; problem: null }
  | { rating: null; problem: 'required' | 'range' }

/**
 * Reads what the participant typed in the rating field. Only a single digit from 1 to 9 is
 * a rating: "0" and "10" belonged to the old 0-10 scale, and "09" is not how a 9 is typed.
 */
export function readTypedMentalEffort(typed: string): TypedMentalEffort {
  const text = typed.trim()
  if (text === '') return { rating: null, problem: 'required' }
  if (!/^[1-9]$/.test(text)) return { rating: null, problem: 'range' }
  return { rating: Number(text), problem: null }
}

/** The nine labels of the scale in one language, in order: the first one is point 1. */
export function mentalEffortLabels(translations: Record<MentalEffortLabelKey, string>): string[] {
  return MENTAL_EFFORT_POINTS.map(point => translations[`mentalEffortLabel${point}`])
}
