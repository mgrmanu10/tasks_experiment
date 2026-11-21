/**
 * The question of the mental-effort rating asked after each verdict: the mental effort the
 * case required, answered on the 9-point scale of Paas (see mental-effort.ts). It names
 * the case by its position in the dossier and the dossier by its code name, the only
 * names the participant sees. The internal case number
 * (1_D_I_1.2) would give away the difficulty and the set (ADR 0002).
 *
 * @param template the translated question, with {caseIndex} and {dossierName}
 * @param caseIndex the case in the dossier, 0-based
 * @param dossierName the code name of the dossier ("Exp 24-Badger IntPhD")
 */
export function ratingPrompt(template: string, caseIndex: number, dossierName: string): string {
  return template.replace('{caseIndex}', String(caseIndex + 1)).replace('{dossierName}', dossierName)
}
