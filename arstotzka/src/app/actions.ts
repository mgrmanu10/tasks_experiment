'use server'

import prisma from '@/lib/prisma'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { isReadyConfirmation } from '@/app/questionnaire/validation'
import { normalizeLanguage } from '@/lib/i18n'
import { nextVersion } from '@/lib/experiment-factors'
import { participantEvent, recordParticipantEvents, type OutgoingParticipantEvent } from '@/lib/participant-events'

export async function loginUser(formData: FormData) {
  const username = formData.get('username') as string
  if (!username) throw new Error('Username is required')

  const cookieStore = cookies()
  const langCookie = cookieStore.get('arstotzka_lang')?.value
  const language = normalizeLanguage(langCookie)

  let user = await prisma.user.findUnique({
    where: { username },
    include: { baselineQuestionnaire: true }
  })

  if (!user) {
    // Count and create in one transaction, so two signups at once can't take the same turn.
    user = await prisma.$transaction(async tx => tx.user.create({
      data: { username, language, version: nextVersion(await tx.user.count()) },
      include: { baselineQuestionnaire: true }
    }))
  } else {
    // Update language on every login so the selector on the landing page is honoured
    user = await prisma.user.update({
      where: { username },
      data: { language },
      include: { baselineQuestionnaire: true }
    })
  }

  cookieStore.set('auth_user_id', user.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
    path: '/'
  })

  if (!user.baselineQuestionnaire) redirect('/questionnaire')
  redirect('/dashboard')
}

export async function submitQuestionnaire(formData: FormData) {
  const authUserId = cookies().get('auth_user_id')?.value

  if (!authUserId) {
    throw new Error('Not authenticated')
  }

  const age = Number(formData.get('age'))
  if (isNaN(age)) throw new Error('Age must be a number')

  if (!isReadyConfirmation(formData.get('readyConfirmation'))) {
    throw new Error('Questionnaire confirmation is invalid')
  }

  // The experiment starts here: its clock counts from this time, and the event log
  // records the start at the same instant. Both are stored with the questionnaire.
  const startedAt = Date.now()
  const started: OutgoingParticipantEvent = {
    ...participantEvent('EXPERIMENT_STARTED', startedAt),
    // One start per participant: a second delivery of this event is ignored.
    id: `experiment-started-${authUserId}`
  }

  await prisma.$transaction(async tx => {
    await tx.baselineQuestionnaire.create({
      data: {
        userId: authUserId,
        age: age,
        gender: formData.get('gender') as string,
        motherLanguage: formData.get('motherLanguage') as string,
        study: formData.get('study') as string,
        work: formData.get('work') as string,
        computerUse: formData.get('computerUse') as string,
        dominantHand: formData.get('dominantHand') as string,
        wearGlasses: formData.get('wearGlasses') as string,
        drowsiness: formData.get('drowsiness') as string,
        hunger: formData.get('hunger') as string,

        timeSinceSmoke: formData.get('timeSinceSmoke') as string,
        timeSinceCaffeine: formData.get('timeSinceCaffeine') as string,
        timeSinceAlcohol: formData.get('timeSinceAlcohol') as string,
        timeSinceActivity: formData.get('timeSinceActivity') as string,
        timeSinceStress: formData.get('timeSinceStress') as string,
      }
    })
    await recordParticipantEvents(tx, authUserId, [started])
  })

  cookies().set('experiment_start_at', String(startedAt), {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    sameSite: 'lax'
  })

  // The tutorial, then the warmup. The resting baseline comes after the warmup.
  redirect('/dashboard?tutorial=1')
}

export async function logoutUser() {
  cookies().delete('auth_user_id')
  cookies().delete('experiment_start_at')
  redirect('/')
}
