import { cookies } from 'next/headers'
import prisma from '@/lib/prisma'
import { EXPERIMENTER_COOKIE, configuredPassword, isValidSessionToken } from '@/lib/experimenter-auth'
import { buildParticipantExport, writeParticipantExport } from '@/lib/participant-export'

export const dynamic = 'force-dynamic'

const CONTENT_TYPES = {
  csv: 'text/csv; charset=utf-8',
  pdf: 'application/pdf',
  zip: 'application/zip'
} as const

type Kind = keyof typeof CONTENT_TYPES

const isKind = (value: string | null): value is Kind => value === 'csv' || value === 'pdf' || value === 'zip'

/**
 * GET /experimenter/download?participant=<username>&file=csv|pdf|zip
 *
 * Only with a valid experimenter session. Regenerates the participant's export from
 * the database, rewrites their folder (so it is the one current version) and sends
 * the file asked for.
 */
export async function GET(request: Request) {
  if (!isValidSessionToken(cookies().get(EXPERIMENTER_COOKIE)?.value, configuredPassword(), Date.now())) {
    return new Response('Unauthorized', { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const kind = params.get('file')
  const username = params.get('participant')
  if (!isKind(kind) || !username) return new Response('Bad request', { status: 400 })

  const user = await prisma.user.findUnique({ where: { username }, select: { id: true } })
  if (!user) return new Response('Unknown participant', { status: 404 })

  const result = await buildParticipantExport(user.id)
  if (!result) return new Response('Nothing to export yet: no baseline questionnaire', { status: 409 })

  try {
    await writeParticipantExport(result)
  } catch (err) {
    console.error('❌ Could not write the export folder of', username, err)
    return new Response('Could not write the export folder', { status: 500 })
  }

  const file = result[kind]
  if (!file) return new Response(`Could not build the ${kind.toUpperCase()}`, { status: 500 })

  const asciiName = file.name.replace(/[^\x20-\x7e]|["\\]/g, '_')
  return new Response(typeof file.content === 'string' ? file.content : new Uint8Array(file.content), {
    headers: {
      'Content-Type': CONTENT_TYPES[kind],
      'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      'Cache-Control': 'no-store'
    }
  })
}
