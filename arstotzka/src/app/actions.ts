'use server'

import prisma from '@/lib/prisma'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function loginUser(formData: FormData) {
  const username = formData.get('username') as string

  if (!username) {
    throw new Error('Username is required')
  }

  // Check if user exists, including their baseline questionnaire status
  let user = await prisma.user.findUnique({
    where: { username },
    include: { baselineQuestionnaire: true }
  })

  // Register automatically if it doesn't exist
  if (!user) {
    user = await prisma.user.create({
      data: { username },
      include: { baselineQuestionnaire: true }
    })
  }

  // Set auth cookie
  cookies().set('auth_user_id', user.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7, // 1 week
    path: '/'
  })

  // Redirect based on questionnaire completion
  if (!user.baselineQuestionnaire) {
    redirect('/questionnaire')
  }

  redirect('/dashboard')
}

export async function submitQuestionnaire(formData: FormData) {
  const authUserId = cookies().get('auth_user_id')?.value

  if (!authUserId) {
    throw new Error('Not authenticated')
  }

  const age = Number(formData.get('age'))
  if (isNaN(age)) throw new Error('Age must be a number')

    await prisma.baselineQuestionnaire.create({
    data: {
      userId: authUserId,
      age: age,
      gender: formData.get('gender') as string,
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
      
      heartDisease: formData.get('heartDisease') as string,
      heartMedicine: formData.get('heartMedicine') as string,
    }
  })

  cookies().set('experiment_start_at', String(Date.now()), {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    sameSite: 'lax'
  })

  redirect('/dashboard')
}

export async function logoutUser() {
  cookies().delete('auth_user_id')
  cookies().delete('experiment_start_at')
  redirect('/')
}
