const READY_CONFIRMATIONS = ['estoy preparado', 'i am ready'] as const

export function isReadyConfirmation(value: FormDataEntryValue | null): boolean {
  if (typeof value !== 'string') return false

  return READY_CONFIRMATIONS.includes(value.trim().toLowerCase() as (typeof READY_CONFIRMATIONS)[number])
}
