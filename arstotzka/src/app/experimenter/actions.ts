'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import prisma from '@/lib/prisma'
import { canSetVersion } from '@/lib/experiment-factors'
import {
  EXPERIMENTER_COOKIE,
  EXPERIMENTER_PATH,
  SESSION_MAX_AGE_SECS,
  configuredPassword,
  createSessionToken,
  isValidSessionToken,
  passwordMatches
} from '@/lib/experimenter-auth'

/** Pause after a wrong password, so guessing it from the login form is slow. */
const WRONG_PASSWORD_DELAY_MS = 1000

export async function loginExperimenter(formData: FormData) {
  const password = configuredPassword()
  if (!password || !passwordMatches(formData.get('password'), password)) {
    await new Promise(resolve => setTimeout(resolve, WRONG_PASSWORD_DELAY_MS))
    redirect(`${EXPERIMENTER_PATH}?error=1`)
  }

  cookies().set(EXPERIMENTER_COOKIE, createSessionToken(password, Date.now()), {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: EXPERIMENTER_PATH,
    maxAge: SESSION_MAX_AGE_SECS
  })
  redirect(EXPERIMENTER_PATH)
}

export async function logoutExperimenter() {
  cookies().delete({ name: EXPERIMENTER_COOKIE, path: EXPERIMENTER_PATH })
  redirect(EXPERIMENTER_PATH)
}

/**
 * Sets the version of a participant who has not started any experimental dossier yet:
 * to undo the shift a test signup leaves in the A/B alternation, or to give a
 * replacement the version of the participant excluded (ADR 0003).
 */
export async function setParticipantVersion(formData: FormData) {
  if (!isValidSessionToken(cookies().get(EXPERIMENTER_COOKIE)?.value, configuredPassword(), Date.now())) {
    redirect(EXPERIMENTER_PATH)
  }
  const username = String(formData.get('username') ?? '')
  const version = formData.get('version')
  if (version !== 'A' && version !== 'B') redirect(`${EXPERIMENTER_PATH}?versionError=1`)

  const user = await prisma.user.findUnique({ where: { username }, select: { id: true } })
  if (!user) redirect(`${EXPERIMENTER_PATH}?versionError=1`)
  const started = await prisma.taskSession.findMany({
    where: { userId: user.id, dossierId: { not: null } },
    select: { dossier: { select: { name: true } } }
  })
  if (!canSetVersion(started.flatMap(s => (s.dossier ? [s.dossier.name] : [])))) {
    redirect(`${EXPERIMENTER_PATH}?versionError=1`)
  }

  await prisma.user.update({ where: { id: user.id }, data: { version } })
  revalidatePath(EXPERIMENTER_PATH)
  redirect(EXPERIMENTER_PATH)
}
