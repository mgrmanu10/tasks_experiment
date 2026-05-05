import { cookies } from 'next/headers'
import Link from 'next/link'
import { loginUser } from '@/app/actions'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'
import Image from 'next/image'
import logoImg from '@/assets/logo.png'

export default function Home() {
  const defaultUsername = `participant-XXX`
  const language = getLanguageFromCookie(cookies().get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language]

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(226,232,240,0.95),_rgba(248,250,252,1)_55%)] flex flex-col items-center justify-start gap-6 px-4 py-8 sm:py-10 font-sans text-slate-800">
      <div className="w-full max-w-4xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">
        {language === 'es' ? TRANSLATIONS.es.closeWarningBanner : TRANSLATIONS.en.closeWarningBanner}
      </div>
      <LanguageSwitcher currentLanguage={language} />

      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-[0_20px_60px_rgba(15,23,42,0.10)] border border-slate-200 overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 flex items-center gap-3">
          <div className="h-3 w-3 rounded-full bg-red-400" />
          <div className="h-3 w-3 rounded-full bg-amber-400" />
          <div className="h-3 w-3 rounded-full bg-emerald-400" />
          <div className="ml-3 text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">{t.welcomeArstotzka}</div>
        </div>

        <div className="grid gap-0 lg:grid-cols-[1.25fr_0.75fr]">
          <section className="px-6 sm:px-10 py-8 sm:py-10 bg-[linear-gradient(180deg,rgba(248,250,252,1)_0%,rgba(255,255,255,1)_100%)]">
            <div className="max-w-2xl">
              {/* <div className="mb-6 inline-flex rounded-full bg-slate-900 px-4 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-white">
                {t.welcomeSubject}
              </div> */}

              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">{t.welcomeGreeting}</h1>
              <p className="mt-4 text-base leading-7 text-slate-700">{t.welcomeBody}</p>
              <p className="mt-4 text-base leading-7 text-slate-700">{t.welcomeRole}</p>
              <p className="mt-4 text-base leading-7 text-slate-700">{t.welcomeEmailNote}</p>
              <p className="mt-4 text-base leading-7 text-slate-700">{t.welcomeMaterials}</p>
              <p className="mt-4 text-base leading-7 text-slate-700">{t.welcomeReady}</p>
              {/* <p className="mt-4 text-base leading-7 text-slate-700">{t.welcomeArstotzkaGlory}</p> */}

              <div className="mt-8 border-t border-slate-200 pt-6">
                <p className="text-sm font-medium text-slate-700">{t.welcomeSignOff}</p>
                <p className="mt-2 text-lg font-semibold tracking-[0.18em] text-slate-900">{t.welcomeOffice}</p>
                <p className="mt-1 text-xs font-bold tracking-[0.28em] text-slate-500">{t.welcomeOrganization}</p>
              </div>
            </div>
          </section>

          <aside className="border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50/80 px-6 sm:px-8 py-8 sm:py-10 flex items-center">
            <div className="w-full">
              <Link
                href="/warmup"
                className="block w-full text-center bg-white border-2 border-blue-600 text-blue-700 hover:bg-blue-50 font-medium py-3 px-4 rounded-md mb-4 transition-colors shadow-sm"
              >
                {t.homeTutorialButton}
              </Link>
              <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
                <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{t.accessPrompt}</h2>
                <p className="text-sm text-slate-500 mt-2">{t.internalUse}</p>
              </div>

              <form action={loginUser} className="space-y-6">
                <div>
                  <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-2">
                    {t.participantId}
                  </label>
                  <input
                    type="text"
                    id="username"
                    name="username"
                    defaultValue={defaultUsername}
                    required
                    className="w-full px-4 py-3 rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-colors"
                    placeholder={t.participantPlaceholder}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                >
                  {t.accessSystem}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link
                  href="/leaderboard"
                  className="text-sm text-slate-600 underline hover:text-slate-900 transition-colors"
                >
                  {t.welcomeLeaderboardButton}
                </Link>
                </div>
              </div>
              <Image src={logoImg} alt="Arstotzka Logo" className="h-20 w-auto mt-20 mb-2 mx-auto" />
                              <p className="mt-2 text-lg font-semibold tracking-[0.18em] text-slate-900">{t.welcomeOffice}</p>
                <p className="mt-1 text-xs font-bold tracking-[0.28em] text-slate-500">{t.welcomeOrganization}</p>
            </div>
          </aside>
        </div>

      </div>
    </div>
  )
}
