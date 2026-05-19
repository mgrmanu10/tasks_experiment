import prisma from '@/lib/prisma'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { sessionId, remainingTime, elapsedTime, currentCaseIndex, caseId, caseTimeMs } = body

    const authUserId = cookies().get('auth_user_id')?.value
    if (!authUserId || !sessionId) {
      return new Response('Unauthorized', { status: 401 })
    }

    await prisma.taskSession.update({
      where: { id: sessionId },
      data: { status: 'INTERRUPTED', remainingTime, elapsedTime, currentCaseIndex }
    })

    if (caseId && typeof caseTimeMs === 'number' && caseTimeMs > 0) {
      const existingCount = await prisma.caseTimeLap.count({
        where: { userId: authUserId, caseId }
      })
      await prisma.caseTimeLap.create({
        data: {
          userId: authUserId,
          caseId,
          sessionId,
          lapNumber: existingCount + 1,
          sessionTimeMs: caseTimeMs
        }
      })
    }

    revalidatePath('/dashboard')
    return new Response('OK', { status: 200 })
  } catch {
    return new Response('Internal Server Error', { status: 500 })
  }
}
