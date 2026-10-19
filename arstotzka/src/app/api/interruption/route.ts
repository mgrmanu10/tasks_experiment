import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { recordInterruption, type InterruptionInput } from '@/lib/interruption'

/** Beacon sent when the page is closed or reloaded with a dossier in progress. */
export async function POST(request: Request) {
  try {
    const body = await request.json() as InterruptionInput

    const authUserId = cookies().get('auth_user_id')?.value
    if (!authUserId || !body.sessionId) {
      return new Response('Unauthorized', { status: 401 })
    }

    await recordInterruption(authUserId, body)

    revalidatePath('/dashboard')
    return new Response('OK', { status: 200 })
  } catch {
    return new Response('Internal Server Error', { status: 500 })
  }
}
