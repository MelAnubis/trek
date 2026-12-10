import { useState } from 'react'
import { Lock, MessageCircle, Mail, Send, CalendarX } from 'lucide-react'
import { journeyApi, type JourneyComment } from '../../api/client'
import { useTranslation } from '../../i18n'

/** Errors the public journey API answers with, as status codes. */
export function publicErrorStatus(err: unknown): number | undefined {
  return (err as { response?: { status?: number } })?.response?.status
}

function errorCode(err: unknown): string | undefined {
  return (err as { response?: { data?: { error?: string } } })?.response?.data?.error
}

const screen = 'min-h-screen page-bg flex items-center justify-center px-4 ![background:var(--bg-secondary)]'
const input = 'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[13px] text-zinc-900 dark:text-white'
const primary = 'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[12px] font-medium disabled:opacity-40'

/** Asks for the password of a protected link; calls onUnlocked once the server set its cookie. */
export function PublicJourneyPasswordGate({ token, onUnlocked }: { token: string; onUnlocked: () => void }) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password) return
    setBusy(true)
    setError(null)
    try {
      await journeyApi.unlockPublicJourney(token, password)
      onUnlocked()
    } catch (err) {
      const status = publicErrorStatus(err)
      setError(status === 429 ? t('journey.public.tooManyAttempts') : t('journey.public.wrongPassword'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={screen}>
      <form onSubmit={submit} className="w-full max-w-[340px] text-center" data-testid="journey-password-gate">
        <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 mb-4">
          <Lock size={20} />
        </div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-white mb-1">{t('journey.public.protectedTitle')}</h1>
        <p className="text-[13px] text-zinc-500 mb-4">{t('journey.public.protectedMessage')}</p>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder={t('journey.public.passwordPlaceholder')}
          aria-label={t('journey.public.passwordPlaceholder')}
          className={input}
        />
        {error && <p className="text-[12px] text-red-500 mt-2" role="alert">{error}</p>}
        <button type="submit" disabled={busy || !password} className={`${primary} w-full mt-3`}>
          {t('journey.public.unlock')}
        </button>
      </form>
    </div>
  )
}

export function PublicJourneyExpired() {
  const { t } = useTranslation()
  return (
    <div className={screen}>
      <div className="text-center">
        <CalendarX size={28} className="mx-auto mb-3 text-zinc-400" />
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">{t('journey.public.expiredTitle')}</h1>
        <p className="text-zinc-500">{t('journey.public.expiredMessage')}</p>
      </div>
    </div>
  )
}

/** The comments on one entry (or on the journey as a whole when entryId is null), with a form to add one. */
export function PublicComments({ token, entryId, comments, onAdded, compact }: {
  token: string
  entryId: number | null
  comments: JourneyComment[]
  onAdded: (c: JourneyComment) => void
  compact?: boolean
}) {
  const { t, locale } = useTranslation()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(() => localStorage.getItem('trek_public_comment_name') || '')
  const [body, setBody] = useState('')
  const [website, setWebsite] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mine = comments.filter(c => (c.entry_id ?? null) === entryId)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !body.trim()) return
    setBusy(true)
    setError(null)
    try {
      const r = await journeyApi.addPublicComment(token, { entry_id: entryId, name: name.trim(), body: body.trim(), website })
      localStorage.setItem('trek_public_comment_name', name.trim())
      if (r.comment) onAdded(r.comment)
      setBody('')
      setOpen(false)
    } catch (err) {
      setError(publicErrorStatus(err) === 429 ? t('journey.public.commentTooMany') : t('journey.public.commentFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={compact ? 'mt-4' : 'mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800'} data-testid={`public-comments-${entryId ?? 'journey'}`}>
      {mine.length > 0 && (
        <div className="flex flex-col gap-2 mb-2">
          {mine.map(c => (
            <div key={c.id} className="text-[12px]">
              <span className="font-semibold text-zinc-700 dark:text-zinc-200">{c.author_name}</span>
              <span className="text-zinc-400"> · {new Date(c.created_at).toLocaleDateString(locale || 'en', { day: 'numeric', month: 'short' })}</span>
              <div className="text-zinc-600 dark:text-zinc-300 whitespace-pre-line break-words">{c.body}</div>
            </div>
          ))}
        </div>
      )}
      {!open ? (
        <button type="button" onClick={e => { e.stopPropagation(); setOpen(true) }} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
          <MessageCircle size={13} /> {entryId === null ? t('journey.public.commentJourney') : t('journey.public.comment')}
        </button>
      ) : (
        <form onSubmit={submit} onClick={e => e.stopPropagation()} className="flex flex-col gap-2">
          <input value={name} onChange={e => setName(e.target.value)} maxLength={60} placeholder={t('journey.public.commentName')} aria-label={t('journey.public.commentName')} className={input} />
          <textarea value={body} onChange={e => setBody(e.target.value)} maxLength={2000} rows={3} placeholder={t('journey.public.commentBody')} aria-label={t('journey.public.commentBody')} className={input} />
          {/* Honeypot: people never see it, bots fill it in. */}
          <input value={website} onChange={e => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="!hidden" name="website" />
          {error && <p className="text-[12px] text-red-500" role="alert">{error}</p>}
          <div className="flex items-center gap-2">
            <button type="submit" disabled={busy || !name.trim() || !body.trim()} className={primary}><Send size={12} /> {t('journey.public.commentSend')}</button>
            <button type="button" onClick={() => setOpen(false)} className="text-[12px] text-zinc-500">{t('common.cancel')}</button>
          </div>
        </form>
      )}
    </div>
  )
}

/** "Get new entries by email": double opt-in, so the answer is always "check your inbox". */
export function PublicFollowForm({ token }: { token: string }) {
  const { t, language } = useTranslation()
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setState('busy')
    try {
      await journeyApi.followPublicJourney(token, email.trim(), language, website)
      setState('sent')
    } catch (err) {
      setError(errorCode(err) === 'invalid_email' ? t('journey.public.followInvalid') : t('journey.public.followFailed'))
      setState('error')
    }
  }

  return (
    <div className="max-w-[460px] mx-auto w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4" data-testid="public-follow">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-zinc-900 dark:text-white mb-1">
        <Mail size={14} /> {t('journey.public.followTitle')}
      </div>
      {state === 'sent' ? (
        <p className="text-[12px] text-zinc-600 dark:text-zinc-300">{t('journey.public.followSent')}</p>
      ) : (
        <>
          <p className="text-[12px] text-zinc-500 mb-3">{t('journey.public.followHint')}</p>
          <form onSubmit={submit} className="flex gap-2">
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t('journey.public.followPlaceholder')} aria-label={t('journey.public.followPlaceholder')} className={input} />
            <input value={website} onChange={e => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="!hidden" name="website" />
            <button type="submit" disabled={state === 'busy' || !email.trim()} className={primary}>{t('journey.public.follow')}</button>
          </form>
          {state === 'error' && error && <p className="text-[12px] text-red-500 mt-2" role="alert">{error}</p>}
        </>
      )}
    </div>
  )
}
