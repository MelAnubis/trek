import { useEffect, useState } from 'react'
import { Lock, Unlock, CalendarClock, Eye, MessageCircle, Mail, Trash2, Check, ChevronDown, ChevronUp } from 'lucide-react'
import { journeyApi, type JourneyShareLinkInfo, type JourneyShareSettings, type JourneyComment, type JourneyFollower } from '../../api/client'
import { useTranslation } from '../../i18n'
import { useToast } from '../shared/Toast'

/**
 * The reader side of a journey's public link: who may open it (password,
 * expiry), how often it was opened, and what readers can do there
 * (comment, follow by email) — with the comments and followers to look after.
 */
export default function JourneyShareReaders({ journeyId, link, onSave }: {
  journeyId: number
  link: JourneyShareLinkInfo
  /** Saves these options; resolves with false when the server refused them. */
  onSave: (patch: JourneyShareSettings) => Promise<boolean>
}) {
  const { t, locale } = useTranslation()
  const [editingPassword, setEditingPassword] = useState(false)
  const [password, setPassword] = useState('')
  const [expiryMode, setExpiryMode] = useState<'keep' | 'date'>('keep')
  const [expiryDate, setExpiryDate] = useState('')

  const fmt = (iso: string) => new Date(iso).toLocaleDateString(locale || 'es', { day: 'numeric', month: 'short', year: 'numeric' })
  const expired = !!link.expires_at && Date.parse(link.expires_at) <= Date.now()

  const savePassword = async () => {
    if (password.length < 4) return
    if (await onSave({ password })) { setEditingPassword(false); setPassword('') }
  }

  const setExpiryInDays = (days: number | null) => {
    if (days === null) return onSave({ expires_at: null })
    const d = new Date()
    d.setDate(d.getDate() + days)
    d.setHours(23, 59, 0, 0)
    return onSave({ expires_at: d.toISOString() })
  }

  const saveExpiryDate = async () => {
    if (!expiryDate) return
    const d = new Date(`${expiryDate}T23:59:00`)
    if (await onSave({ expires_at: d.toISOString() })) setExpiryMode('keep')
  }

  const row = 'flex items-center gap-2.5 px-3 py-2 rounded-lg border text-[12px] font-medium text-left transition-all'
  const on = 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
  const off = 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:border-zinc-400'
  const chip = 'px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-[11px] text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
  const label = 'text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-500 block'

  return (
    <div className="flex flex-col gap-3" data-testid="journey-share-readers">
      {/* Views */}
      <div className="flex items-center gap-2 text-[11px] text-zinc-500">
        <Eye size={12} />
        <span>{t('journey.share.views', { count: link.view_count ?? 0 })}</span>
        {link.last_viewed_at && <span className="text-zinc-400">· {t('journey.share.lastView', { date: fmt(link.last_viewed_at) })}</span>}
      </div>

      {/* Access */}
      <div className="flex flex-col gap-1.5">
        <span className={label}>{t('journey.share.access')}</span>

        {!editingPassword ? (
          <div className={`${row} ${link.has_password ? on : off} !cursor-default`}>
            {link.has_password ? <Lock size={13} /> : <Unlock size={13} />}
            <span className="flex-1">{link.has_password ? t('journey.share.passwordOn') : t('journey.share.passwordOff')}</span>
            <button type="button" className="underline text-[11px] opacity-80 hover:opacity-100" onClick={() => setEditingPassword(true)}>
              {link.has_password ? t('journey.share.passwordChange') : t('journey.share.passwordAdd')}
            </button>
            {link.has_password && (
              <button type="button" className="underline text-[11px] opacity-80 hover:opacity-100" onClick={() => onSave({ password: null })}>
                {t('journey.share.passwordRemove')}
              </button>
            )}
          </div>
        ) : (
          <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); savePassword() }}>
            <input
              type="password"
              autoFocus
              autoComplete="new-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={t('journey.share.passwordPlaceholder')}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[12px]"
            />
            <button type="submit" disabled={password.length < 4} className="px-2.5 py-1.5 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[11px] font-medium disabled:opacity-40">
              {t('common.save')}
            </button>
            <button type="button" className="text-[11px] text-zinc-500" onClick={() => { setEditingPassword(false); setPassword('') }}>
              {t('common.cancel')}
            </button>
          </form>
        )}

        <div className={`${row} ${link.expires_at ? on : off} !cursor-default`}>
          <CalendarClock size={13} />
          <span className="flex-1">
            {!link.expires_at
              ? t('journey.share.expiryNever')
              : expired
                ? t('journey.share.expired', { date: fmt(link.expires_at) })
                : t('journey.share.expiresOn', { date: fmt(link.expires_at) })}
          </span>
        </div>
        {expiryMode === 'keep' ? (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={chip} onClick={() => setExpiryInDays(1)}>{t('journey.share.expiry1d')}</button>
            <button type="button" className={chip} onClick={() => setExpiryInDays(7)}>{t('journey.share.expiry7d')}</button>
            <button type="button" className={chip} onClick={() => setExpiryInDays(30)}>{t('journey.share.expiry30d')}</button>
            <button type="button" className={chip} onClick={() => setExpiryMode('date')}>{t('journey.share.expiryDate')}</button>
            {link.expires_at && <button type="button" className={chip} onClick={() => setExpiryInDays(null)}>{t('journey.share.expiryNeverAction')}</button>}
          </div>
        ) : (
          <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); saveExpiryDate() }}>
            <input
              type="date"
              value={expiryDate}
              min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
              onChange={e => setExpiryDate(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[12px]"
            />
            <button type="submit" disabled={!expiryDate} className="px-2.5 py-1.5 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[11px] font-medium disabled:opacity-40">
              {t('common.save')}
            </button>
            <button type="button" className="text-[11px] text-zinc-500" onClick={() => setExpiryMode('keep')}>{t('common.cancel')}</button>
          </form>
        )}
      </div>

      {/* Readers */}
      <div className="flex flex-col gap-1.5">
        <span className={label}>{t('journey.share.readers')}</span>
        <button type="button" onClick={() => onSave({ allow_comments: !link.allow_comments })} className={`${row} ${link.allow_comments ? on : off}`} aria-pressed={!!link.allow_comments}>
          <MessageCircle size={13} />
          <span className="flex-1">{t('journey.share.allowComments')}</span>
          {link.allow_comments && <Check size={12} />}
        </button>
        <button
          type="button"
          disabled={!link.mail_available && !link.allow_follow}
          onClick={() => onSave({ allow_follow: !link.allow_follow })}
          className={`${row} ${link.allow_follow ? on : off} disabled:opacity-50 disabled:cursor-not-allowed`}
          aria-pressed={!!link.allow_follow}
        >
          <Mail size={13} />
          <span className="flex-1">{t('journey.share.allowFollow')}</span>
          {link.allow_follow && <Check size={12} />}
        </button>
        {!link.mail_available && <p className="text-[11px] text-zinc-500 leading-snug">{t('journey.share.followNeedsMail')}</p>}
      </div>

      <CommentsList journeyId={journeyId} count={link.comment_count ?? 0} />
      <FollowersList journeyId={journeyId} active={link.followers?.active ?? 0} pending={link.followers?.pending ?? 0} />
    </div>
  )
}

function Expander({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" onClick={onToggle} className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 self-start">
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {title}
      </button>
      {open && children}
    </div>
  )
}

function CommentsList({ journeyId, count }: { journeyId: number; count: number }) {
  const { t, locale } = useTranslation()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [comments, setComments] = useState<JourneyComment[] | null>(null)

  useEffect(() => {
    if (!open || comments) return
    journeyApi.listComments(journeyId).then(d => setComments(d.comments)).catch(() => setComments([]))
  }, [open, comments, journeyId])

  const remove = async (id: number) => {
    try {
      await journeyApi.deleteComment(journeyId, id)
      setComments(cs => (cs || []).filter(c => c.id !== id))
    } catch { toast.error(t('journey.share.updateFailed')) }
  }

  const shown = comments?.length ?? count
  return (
    <Expander title={t('journey.share.commentsCount', { count: shown })} open={open} onToggle={() => setOpen(o => !o)}>
      {comments && comments.length === 0 && <p className="text-[11px] text-zinc-500">{t('journey.share.noComments')}</p>}
      {comments?.map(c => (
        <div key={c.id} className="flex items-start gap-2 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
              {c.author_name} <span className="font-normal text-zinc-400">· {new Date(c.created_at).toLocaleDateString(locale || 'es')}</span>
            </div>
            <div className="text-[12px] text-zinc-600 dark:text-zinc-300 whitespace-pre-line break-words">{c.body}</div>
          </div>
          <button type="button" onClick={() => remove(c.id)} aria-label={t('journey.share.deleteComment')} className="text-zinc-400 hover:text-red-500">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </Expander>
  )
}

function FollowersList({ journeyId, active, pending }: { journeyId: number; active: number; pending: number }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [followers, setFollowers] = useState<JourneyFollower[] | null>(null)

  useEffect(() => {
    if (!open || followers) return
    journeyApi.listFollowers(journeyId).then(d => setFollowers(d.followers)).catch(() => setFollowers([]))
  }, [open, followers, journeyId])

  const remove = async (id: number) => {
    try {
      await journeyApi.removeFollower(journeyId, id)
      setFollowers(fs => (fs || []).filter(f => f.id !== id))
    } catch { toast.error(t('journey.share.updateFailed')) }
  }

  const activeNow = followers ? followers.filter(f => f.status === 'active').length : active
  const pendingNow = followers ? followers.filter(f => f.status === 'pending').length : pending
  const title = pendingNow
    ? t('journey.share.followersCountPending', { count: activeNow, pending: pendingNow })
    : t('journey.share.followersCount', { count: activeNow })
  return (
    <Expander title={title} open={open} onToggle={() => setOpen(o => !o)}>
      {followers && followers.length === 0 && <p className="text-[11px] text-zinc-500">{t('journey.share.noFollowers')}</p>}
      {followers?.map(f => (
        <div key={f.id} className="flex items-center gap-2 text-[12px] text-zinc-600 dark:text-zinc-300">
          <Mail size={12} className="text-zinc-400" />
          <span className="flex-1 truncate">{f.email}</span>
          {f.status === 'pending' && <span className="text-[10px] uppercase tracking-wide text-amber-600">{t('journey.share.followerPending')}</span>}
          <button type="button" onClick={() => remove(f.id)} aria-label={t('journey.share.removeFollower')} className="text-zinc-400 hover:text-red-500">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </Expander>
  )
}
