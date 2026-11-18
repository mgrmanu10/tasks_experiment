'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  EXPERIMENTER_COOKIE,
  EXPERIMENTER_PATH,
  SESSION_MAX_AGE_SECS,
  configuredPassword,
  createSessionToken,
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
