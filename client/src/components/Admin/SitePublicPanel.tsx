/**
 * Administración → «Sitio público»: todo lo que se ve en la zona pública
 * (#ESTODOBAJADA) en una pantalla. Qué rutas salen y en qué orden, qué
 * travesías alimentan «Relatos», qué va en portada y los textos fijos de la
 * página, que antes solo se cambiaban tocando las traducciones y desplegando.
 */
import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { ArrowDown, ArrowUp, Clock, ExternalLink, Eye, EyeOff, FileText, Loader2, Pencil, Plus, RotateCcw, Save, Send, Star, X } from 'lucide-react'
import { siteApi, type SiteAdmin, type SiteTexts } from '../../api/client'
import { useTranslation } from '../../i18n'
import { useToast } from '../shared/Toast'
import { getApiErrorMessage } from '../../types'
import es from '../../i18n/translations/es'
import en from '../../i18n/translations/en'

const card = 'bg-white rounded-xl border border-slate-200 p-5 mb-4'
const h3 = 'text-sm font-semibold text-slate-900'
const hint = 'text-xs text-slate-500 mt-1'
const btn = 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:border-slate-400 disabled:opacity-40 disabled:cursor-not-allowed'
const btnDark = 'inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed'
const iconBtn = 'p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed'

export default function SitePublicPanel() {
  const { t, locale } = useTranslation()
  const toast = useToast()
  const [data, setData] = useState<SiteAdmin | null>(null)
  const [busy, setBusy] = useState(false)
  const [texts, setTexts] = useState<SiteTexts>({})
  const [textsDirty, setTextsDirty] = useState(false)
  const [addId, setAddId] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const [scheduling, setScheduling] = useState<number | null>(null)
  const [when, setWhen] = useState('')

  useEffect(() => {
    let alive = true
    siteApi.admin()
      .then(d => { if (alive) { setData(d); setTexts(d.texts) } })
      .catch(err => { if (alive) toast.error(getApiErrorMessage(err, t('admin.site.loadError'))) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Runs a change, then reloads the panel so it shows what the server kept. */
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true)
    try {
      await fn()
      if (ok) toast.success(ok)
      const d = await siteApi.admin()
      setData(d)
      if (!textsDirty) setTexts(d.texts)
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('admin.site.saveError')))
    } finally {
      setBusy(false)
    }
  }

  if (!data) {
    return <div className="flex items-center gap-2 text-sm text-slate-500 py-12 justify-center"><Loader2 size={16} className="animate-spin" />{t('common.loading')}</div>
  }

  /** The public-version form under a route row, when that row is being edited. */
  const versionForm = (r: AdminRoute) => editing === r.id && (
    <PublicVersionForm
      route={r}
      busy={busy}
      onCancel={() => setEditing(null)}
      onSave={async body => {
        setBusy(true)
        try {
          await siteApi.setRouteVersion(r.id, body)
          toast.success(t('admin.site.saved'))
          setData(await siteApi.admin())
          setEditing(null)
          return null
        } catch (err) {
          const res = (err as { response?: { data?: { field?: string } } }).response?.data
          toast.error(getApiErrorMessage(err, t('admin.site.saveError')))
          return res?.field ?? null
        } finally {
          setBusy(false)
        }
      }}
    />
  )

  const move = (i: number, dir: -1 | 1) => {
    const ids = data.routes.map(r => r.id)
    const j = i + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    run(() => siteApi.setRouteOrder(ids))
  }

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('admin.site.title')}</h2>
          <p className="text-sm text-slate-500 mt-1">{t('admin.site.subtitle')}</p>
        </div>
        <a href="/explora" target="_blank" rel="noopener noreferrer" className={btn}>
          <ExternalLink size={13} />{t('admin.site.preview')}
        </a>
      </div>

      <HeroCard data={data} busy={busy} onSet={hero => run(() => siteApi.setHero(hero), t('admin.site.saved'))} />

      {/* Rutas */}
      <section className={card} aria-labelledby="site-routes">
        <h3 id="site-routes" className={h3}>{t('admin.site.routes')}</h3>
        <p className={hint}>{t('admin.site.routesHint')}</p>
        {data.routes.length === 0
          ? <p className="text-sm text-slate-400 mt-4">{t('admin.site.noRoutes')}</p>
          : (
            <ol className="mt-4 divide-y divide-slate-100 border border-slate-100 rounded-lg">
              {data.routes.map((r, i) => (
                <li key={r.id} data-testid="site-admin-route">
                  <div className="flex items-center gap-3 px-3 py-2">
                    <span className="w-6 text-xs text-slate-400 tabular-nums text-right">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{r.title}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {r.owner}{r.cycling ? ` · ${t('site.bike')}` : ''}{!r.ordered ? ` · ${t('admin.site.unordered')}` : ''}
                        {hasPublicVersion(r) ? ` · ${t('admin.site.ownVersion')}` : ''}
                        {r.slug ? ` · /rutas/${r.slug}` : ''}
                      </div>
                    </div>
                    <button type="button" className={iconBtn} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={t('admin.site.moveUp')} title={t('admin.site.moveUp')}><ArrowUp size={15} /></button>
                    <button type="button" className={iconBtn} disabled={busy || i === data.routes.length - 1} onClick={() => move(i, 1)} aria-label={t('admin.site.moveDown')} title={t('admin.site.moveDown')}><ArrowDown size={15} /></button>
                    <a href={`/rutas/${r.slug || r.id}`} target="_blank" rel="noopener noreferrer" className={iconBtn} aria-label={t('admin.site.view')} title={t('admin.site.view')}><ExternalLink size={15} /></a>
                    <button
                      type="button"
                      className={iconBtn}
                      onClick={() => setEditing(editing === r.id ? null : r.id)}
                      aria-expanded={editing === r.id}
                      aria-label={t('admin.site.publicVersion')}
                      title={t('admin.site.publicVersion')}
                    >
                      <Pencil size={15} />
                    </button>
                    <button type="button" className={iconBtn} disabled={busy} onClick={() => run(() => siteApi.setRouteState(r.id, 'draft'), t('admin.site.toDraftDone'))} aria-label={t('admin.site.toDraft')} title={t('admin.site.toDraft')}>
                      <FileText size={15} />
                    </button>
                    <button type="button" className={btn} disabled={busy} onClick={() => run(() => siteApi.setRoutePublic(r.id, false), t('admin.site.routeHidden'))}>
                      <EyeOff size={13} />{t('admin.site.hide')}
                    </button>
                  </div>
                  {versionForm(r)}
                </li>
              ))}
            </ol>
          )}
        {data.candidates.length > 0 && (
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            <select
              value={addId}
              onChange={e => setAddId(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
              aria-label={t('admin.site.addRoute')}
            >
              <option value="">{t('admin.site.addRoutePlaceholder')}</option>
              {data.candidates.map(c => <option key={c.id} value={c.id}>{c.title} — {c.owner}</option>)}
            </select>
            <button
              type="button"
              className={btn}
              disabled={busy || !addId}
              onClick={() => { const id = Number(addId); setAddId(''); run(() => siteApi.setRouteState(id, 'draft'), t('admin.site.draftCreated')) }}
            >
              <FileText size={13} />{t('admin.site.asDraft')}
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !addId}
              onClick={() => { const id = Number(addId); setAddId(''); run(() => siteApi.setRoutePublic(id, true), t('admin.site.routePublished')) }}
            >
              <Plus size={13} />{t('admin.site.publish')}
            </button>
          </div>
        )}
      </section>

      {/* Borradores y programadas */}
      <section className={card} aria-labelledby="site-pending">
        <h3 id="site-pending" className={`${h3} flex items-center gap-1.5`}><Clock size={14} />{t('admin.site.pending')}</h3>
        <p className={hint}>{t('admin.site.pendingHint')}</p>
        {data.scheduled.length + data.drafts.length === 0
          ? <p className="text-sm text-slate-400 mt-4">{t('admin.site.noPending')}</p>
          : (
            <ul className="mt-4 divide-y divide-slate-100 border border-slate-100 rounded-lg">
              {[...data.scheduled, ...data.drafts].map(r => (
                <li key={r.id} data-testid="site-admin-pending">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${r.state === 'scheduled' ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-600'}`}>
                      {r.state === 'scheduled' ? t('admin.site.stateScheduled') : t('admin.site.stateDraft')}
                    </span>
                    <div className="flex-1 min-w-[160px]">
                      <div className="text-sm font-medium text-slate-900 truncate">{r.title}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {r.owner}
                        {r.state === 'scheduled' && r.publish_at ? ` · ${t('admin.site.publishesOn', { date: fmtWhen(r.publish_at, locale) })}` : ''}
                        {hasPublicVersion(r) ? ` · ${t('admin.site.ownVersion')}` : ''}
                      </div>
                    </div>
                    <a href={`/rutas/${r.id}/vista-previa`} target="_blank" rel="noopener noreferrer" className={iconBtn} aria-label={t('admin.site.previewRoute')} title={t('admin.site.previewRoute')}><Eye size={15} /></a>
                    <button type="button" className={iconBtn} onClick={() => setEditing(editing === r.id ? null : r.id)} aria-expanded={editing === r.id} aria-label={t('admin.site.publicVersion')} title={t('admin.site.publicVersion')}>
                      <Pencil size={15} />
                    </button>
                    <button type="button" className={iconBtn} onClick={() => { setScheduling(scheduling === r.id ? null : r.id); setWhen(toLocalInput(r.publish_at ?? defaultWhen())) }} aria-expanded={scheduling === r.id} aria-label={t('admin.site.schedule')} title={t('admin.site.schedule')}>
                      <Clock size={15} />
                    </button>
                    {r.state === 'scheduled' && (
                      <button type="button" className={iconBtn} disabled={busy} onClick={() => run(() => siteApi.setRouteState(r.id, 'draft'), t('admin.site.toDraftDone'))} aria-label={t('admin.site.toDraft')} title={t('admin.site.toDraft')}>
                        <FileText size={15} />
                      </button>
                    )}
                    {r.state === 'draft' && (
                      <button type="button" className={iconBtn} disabled={busy} onClick={() => run(() => siteApi.setRouteState(r.id, 'none'), t('admin.site.draftDiscarded'))} aria-label={t('admin.site.discardDraft')} title={t('admin.site.discardDraft')}>
                        <X size={15} />
                      </button>
                    )}
                    <button type="button" className={btn} disabled={busy} onClick={() => run(() => siteApi.setRouteState(r.id, 'published'), t('admin.site.routePublished'))}>
                      <Send size={13} />{t('admin.site.publishNow')}
                    </button>
                  </div>
                  {scheduling === r.id && (
                    <form
                      className="mx-3 mb-3 p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-end gap-2"
                      aria-label={t('admin.site.schedule')}
                      onSubmit={e => {
                        e.preventDefault()
                        const at = new Date(when).getTime()
                        if (!Number.isFinite(at) || at <= Date.now()) { toast.error(t('admin.site.scheduleFuture')); return }
                        run(async () => { await siteApi.setRouteState(r.id, 'scheduled', at); setScheduling(null) }, t('admin.site.scheduledDone', { date: fmtWhen(at, locale) }))
                      }}
                    >
                      <label className="flex-1 min-w-[200px]">
                        <span className="block text-xs font-semibold text-slate-700 mb-1">{t('admin.site.scheduleAt')}</span>
                        <input type="datetime-local" value={when} min={toLocalInput(Date.now())} onChange={e => setWhen(e.target.value)} required className={`${field} border-slate-200`} />
                      </label>
                      <button type="button" className={btn} disabled={busy} onClick={() => setScheduling(null)}>{t('common.cancel')}</button>
                      <button type="submit" className={btnDark} disabled={busy || !when}><Clock size={14} />{t('admin.site.scheduleSave')}</button>
                    </form>
                  )}
                  {versionForm(r)}
                </li>
              ))}
            </ul>
          )}
      </section>

      {/* Relatos */}
      <section className={card} aria-labelledby="site-stories">
        <h3 id="site-stories" className={h3}>{t('admin.site.journals')}</h3>
        <p className={hint}>{t('admin.site.journalsHint')}</p>
        {data.journals.length === 0
          ? <p className="text-sm text-slate-400 mt-4">{t('admin.site.noJournals')}</p>
          : (
            <ul className="mt-4 divide-y divide-slate-100 border border-slate-100 rounded-lg max-h-[360px] overflow-y-auto">
              {data.journals.map(j => (
                <li key={j.id} className="flex items-center gap-3 px-3 py-2">
                  <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-black"
                      checked={j.site_journal}
                      disabled={busy}
                      onChange={e => { const on = e.target.checked; run(() => siteApi.setJournal(j.id, on), t('admin.site.saved')) }}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-900 truncate">{j.title || t('admin.site.untitled')}</span>
                      <span className="block text-xs text-slate-500">{j.owner} · {t('admin.site.postsCount', { count: j.published_posts })}</span>
                    </span>
                  </label>
                  <a href={`/journey/${j.id}`} target="_blank" rel="noopener noreferrer" className={iconBtn} aria-label={t('admin.site.edit')} title={t('admin.site.edit')}><ExternalLink size={15} /></a>
                </li>
              ))}
            </ul>
          )}
      </section>

      <PagesCard data={data} busy={busy} run={run} />

      <TextsCard
        keys={data.text_keys}
        langs={data.text_langs}
        texts={texts}
        dirty={textsDirty}
        busy={busy}
        onChange={(lang, key, value) => {
          setTexts(prev => ({ ...prev, [lang]: { ...prev[lang], [key]: value } }))
          setTextsDirty(true)
        }}
        onReset={() => { setTexts(data.texts); setTextsDirty(false) }}
        onSave={() => run(async () => {
          const r = await siteApi.setTexts(texts)
          setTexts(r.texts)
          setTextsDirty(false)
        }, t('admin.site.saved'))}
      />
    </div>
  )
}

type AdminRoute = SiteAdmin['routes'][number]
type VersionBody = { title: string; description: string; cover: string; slug: string }

const hasPublicVersion = (r: AdminRoute) => !!(r.site_title || r.site_description || r.site_cover)

/** Tomorrow at 9:00, local time: the usual moment to schedule for. */
function defaultWhen(): number {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(9, 0, 0, 0)
  return d.getTime()
}
/** ms → the value of a datetime-local input (local time, minutes). */
function toLocalInput(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
const fmtWhen = (ms: number, locale: string) => new Date(ms).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })
const field = 'w-full px-3 py-2 border rounded-lg text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400'

/** "Camino de Santiago Francés" → "camino-de-santiago-frances" (the server checks it again). */
function slugify(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '')
}

/**
 * What the site shows for one route instead of the trip's own title, text
 * and cover, and its readable address. Empty = the trip's own (shown in grey).
 */
function PublicVersionForm({ route, busy, onCancel, onSave }: {
  route: AdminRoute; busy: boolean; onCancel: () => void
  onSave: (body: VersionBody) => Promise<string | null>
}) {
  const { t } = useTranslation()
  const [v, setV] = useState<VersionBody>({
    title: route.site_title ?? '', description: route.site_description ?? '', cover: route.site_cover ?? '', slug: route.slug ?? '',
  })
  const [bad, setBad] = useState<string | null>(null)
  const set = (k: keyof VersionBody) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setV(p => ({ ...p, [k]: e.target.value })); setBad(null) }
  const border = (k: string) => (bad === k ? 'border-red-400' : 'border-slate-200')
  const cover = v.cover.trim() || route.trip_cover
  const id = `pv-${route.id}`
  return (
    <form
      className="mx-3 mb-3 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-4"
      aria-label={t('admin.site.publicVersion')}
      onSubmit={async e => { e.preventDefault(); setBad(await onSave(v)) }}
    >
      <p className="text-xs text-slate-500">{t('admin.site.publicVersionHint')}</p>
      <div>
        <label htmlFor={`${id}-title`} className="block text-xs font-semibold text-slate-700 mb-1">{t('admin.site.pv.title')}</label>
        <input id={`${id}-title`} type="text" value={v.title} onChange={set('title')} placeholder={route.trip_title} maxLength={120} className={`${field} ${border('title')}`} />
      </div>
      <div>
        <label htmlFor={`${id}-description`} className="block text-xs font-semibold text-slate-700 mb-1">{t('admin.site.pv.description')}</label>
        <textarea id={`${id}-description`} value={v.description} onChange={set('description')} placeholder={route.trip_description || t('admin.site.pv.noDescription')} maxLength={4000} rows={4} className={`${field} ${border('description')}`} />
        {!v.description.trim() && route.trip_description && <p className="text-xs text-amber-600 mt-1">{t('admin.site.pv.tripDescriptionShown')}</p>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-3 items-start">
        <div>
          <label htmlFor={`${id}-cover`} className="block text-xs font-semibold text-slate-700 mb-1">{t('admin.site.pv.cover')}</label>
          <input id={`${id}-cover`} type="text" inputMode="url" value={v.cover} onChange={set('cover')} placeholder={route.trip_cover || 'https://…'} maxLength={1000} className={`${field} ${border('cover')}`} />
          <p className="text-xs text-slate-400 mt-1">{t('admin.site.pv.coverHint')}</p>
        </div>
        <div className="aspect-[16/9] bg-slate-200 rounded overflow-hidden">
          {cover && <img src={cover} alt="" className="w-full h-full object-cover" />}
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-slug`} className="block text-xs font-semibold text-slate-700 mb-1">{t('admin.site.pv.slug')}</label>
        <div className="flex gap-2 items-center">
          <span className="text-sm text-slate-500 shrink-0">/rutas/</span>
          <input id={`${id}-slug`} type="text" value={v.slug} onChange={set('slug')} placeholder={String(route.id)} maxLength={80} className={`${field} ${border('slug')}`} />
          <button type="button" className={btn} onClick={() => { setV(p => ({ ...p, slug: slugify(p.title.trim() || route.trip_title) })); setBad(null) }}>
            {t('admin.site.pv.fromTitle')}
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-1">{t('admin.site.pv.slugHint', { id: route.id })}</p>
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" className={btn} disabled={busy} onClick={onCancel}>{t('common.cancel')}</button>
        <button type="submit" className={btnDark} disabled={busy}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}{t('admin.site.pv.save')}
        </button>
      </div>
    </form>
  )
}

/**
 * Páginas libres («Quiénes somos», «Contacto»…): un post del blog de una
 * travesía, escrito con el editor de siempre, con su dirección en /paginas/ y
 * su sitio en el menú de la web.
 */
function PagesCard({ data, busy, run }: { data: SiteAdmin; busy: boolean; run: (fn: () => Promise<unknown>, ok?: string) => Promise<void> }) {
  const { t } = useTranslation()
  const [addId, setAddId] = useState('')
  const [addSlug, setAddSlug] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [slug, setSlug] = useState('')
  const pages = data.pages
  const move = (i: number, dir: -1 | 1) => {
    const ids = pages.map(p => p.post_id)
    const j = i + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    run(() => siteApi.setPageOrder(ids))
  }
  const published = (status: string) => status === 'published'
  return (
    <section className={card} aria-labelledby="site-pages">
      <h3 id="site-pages" className={`${h3} flex items-center gap-1.5`}><FileText size={14} />{t('admin.site.pages')}</h3>
      <p className={hint}>{t('admin.site.pagesHint')}</p>
      {pages.length === 0
        ? <p className="text-sm text-slate-400 mt-4">{t('admin.site.noPages')}</p>
        : (
          <ol className="mt-4 divide-y divide-slate-100 border border-slate-100 rounded-lg">
            {pages.map((p, i) => (
              <li key={p.post_id} data-testid="site-admin-page">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${published(p.status) ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                    {published(p.status) ? t('admin.site.pagePublished') : t('admin.site.pageNotPublished')}
                  </span>
                  <div className="flex-1 min-w-[160px]">
                    <div className="text-sm font-medium text-slate-900 truncate">{p.title || t('admin.site.untitled')}</div>
                    <div className="text-xs text-slate-500 truncate">/paginas/{p.slug} · {p.journey_title}</div>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 accent-black" checked={p.in_menu} disabled={busy}
                      onChange={e => { const on = e.target.checked; run(() => siteApi.setPage(p.post_id, { in_menu: on }), t('admin.site.saved')) }} />
                    {t('admin.site.inMenu')}
                  </label>
                  <button type="button" className={iconBtn} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={t('admin.site.moveUp')} title={t('admin.site.moveUp')}><ArrowUp size={15} /></button>
                  <button type="button" className={iconBtn} disabled={busy || i === pages.length - 1} onClick={() => move(i, 1)} aria-label={t('admin.site.moveDown')} title={t('admin.site.moveDown')}><ArrowDown size={15} /></button>
                  <a href={`/journey/${p.journey_id}/blog/${p.post_id}`} target="_blank" rel="noopener noreferrer" className={iconBtn} aria-label={t('admin.site.writePage')} title={t('admin.site.writePage')}><Pencil size={15} /></a>
                  {published(p.status) && <a href={`/paginas/${p.slug}`} target="_blank" rel="noopener noreferrer" className={iconBtn} aria-label={t('admin.site.view')} title={t('admin.site.view')}><ExternalLink size={15} /></a>}
                  <button type="button" className={iconBtn} onClick={() => { setEditing(editing === p.post_id ? null : p.post_id); setSlug(p.slug) }} aria-expanded={editing === p.post_id} aria-label={t('admin.site.pageAddress')} title={t('admin.site.pageAddress')}>
                    <span className="text-[11px] font-mono">/</span>
                  </button>
                  <button type="button" className={btn} disabled={busy} onClick={() => run(() => siteApi.removePage(p.post_id), t('admin.site.pageRemoved'))}>
                    <X size={13} />{t('admin.site.removePage')}
                  </button>
                </div>
                {editing === p.post_id && (
                  <form className="mx-3 mb-3 p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-end gap-2" aria-label={t('admin.site.pageAddress')}
                    onSubmit={e => { e.preventDefault(); run(async () => { await siteApi.setPage(p.post_id, { slug }); setEditing(null) }, t('admin.site.saved')) }}>
                    <label className="flex-1 min-w-[200px]">
                      <span className="block text-xs font-semibold text-slate-700 mb-1">{t('admin.site.pageAddress')}</span>
                      <span className="flex items-center gap-2"><span className="text-sm text-slate-500">/paginas/</span>
                        <input type="text" value={slug} onChange={e => setSlug(e.target.value)} maxLength={80} className={`${field} border-slate-200`} /></span>
                    </label>
                    <button type="button" className={btn} disabled={busy} onClick={() => setEditing(null)}>{t('common.cancel')}</button>
                    <button type="submit" className={btnDark} disabled={busy || !slug.trim()}><Save size={14} />{t('common.save')}</button>
                  </form>
                )}
              </li>
            ))}
          </ol>
        )}
      {data.page_candidates.length > 0 && (
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <select
            value={addId}
            onChange={e => {
              setAddId(e.target.value)
              const c = data.page_candidates.find(x => x.post_id === e.target.value)
              setAddSlug(c ? slugify(c.title) : '')
            }}
            className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            aria-label={t('admin.site.addPage')}
          >
            <option value="">{t('admin.site.addPagePlaceholder')}</option>
            {data.page_candidates.map(c => (
              <option key={c.post_id} value={c.post_id}>
                {(c.title || t('admin.site.untitled'))} — {c.journey_title}{published(c.status) ? '' : ` (${t('admin.site.pageNotPublished').toLowerCase()})`}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1.5 sm:w-[260px]">
            <span className="text-sm text-slate-500 shrink-0">/paginas/</span>
            <input type="text" value={addSlug} onChange={e => setAddSlug(e.target.value)} maxLength={80} aria-label={t('admin.site.pageAddress')} className={`${field} border-slate-200`} />
          </div>
          <button
            type="button"
            className={btn}
            disabled={busy || !addId || !addSlug.trim()}
            onClick={() => { const id = addId; const s = addSlug; run(async () => { await siteApi.setPage(id, { slug: s }); setAddId(''); setAddSlug('') }, t('admin.site.pageAdded')) }}
          >
            <Plus size={13} />{t('admin.site.makePage')}
          </button>
        </div>
      )}
    </section>
  )
}

function HeroCard({ data, busy, onSet }: { data: SiteAdmin; busy: boolean; onSet: (hero: string | null) => void }) {
  const { t } = useTranslation()
  const options = useMemo(() => [
    ...data.routes.map(r => ({ value: `route:${r.id}`, label: `${t('site.route')} · ${r.title}` })),
    ...data.stories.map(s => ({ value: `story:${s.id}`, label: `${t('site.story')} · ${s.title}` })),
  ], [data, t])
  const value = data.hero && data.hero_active ? data.hero : ''
  return (
    <section className={card} aria-labelledby="site-hero">
      <h3 id="site-hero" className={`${h3} flex items-center gap-1.5`}><Star size={14} />{t('admin.site.hero')}</h3>
      <p className={hint}>{t('admin.site.heroHint')}</p>
      {data.hero && !data.hero_active && <p className="text-xs text-amber-600 mt-2">{t('admin.site.heroGone')}</p>}
      <select
        value={value}
        disabled={busy}
        onChange={e => onSet(e.target.value || null)}
        className="mt-3 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
        aria-label={t('admin.site.hero')}
      >
        <option value="">{t('admin.site.heroAuto')}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </section>
  )
}

const LANG_LABEL: Record<string, string> = { es: 'Español', en: 'English' }
const LONG_KEYS = new Set(['joinText'])

function TextsCard({ keys, langs, texts, dirty, busy, onChange, onReset, onSave }: {
  keys: string[]; langs: string[]; texts: SiteTexts; dirty: boolean; busy: boolean
  onChange: (lang: string, key: string, value: string) => void; onReset: () => void; onSave: () => void
}) {
  const { t } = useTranslation()
  return (
    <section className={card} aria-labelledby="site-texts">
      <h3 id="site-texts" className={h3}>{t('admin.site.texts')}</h3>
      <p className={hint}>{t('admin.site.textsHint')}</p>
      <div className="mt-4 space-y-5">
        {keys.map(key => (
          <div key={key}>
            <div className="text-xs font-semibold text-slate-700 mb-1.5">{t(`admin.site.text.${key}`)}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {langs.map(lang => {
                const props = {
                  value: texts[lang]?.[key] ?? '',
                  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(lang, key, e.target.value),
                  placeholder: defaultText(lang, key),
                  maxLength: 400,
                  className: 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400',
                  'aria-label': `${t(`admin.site.text.${key}`)} (${LANG_LABEL[lang] || lang})`,
                }
                return (
                  <label key={lang} className="block">
                    <span className="block text-[11px] uppercase tracking-wide text-slate-400 mb-0.5">{LANG_LABEL[lang] || lang}</span>
                    {LONG_KEYS.has(key) ? <textarea {...props} rows={3} /> : <input type="text" {...props} />}
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 flex gap-2 justify-end">
        <button type="button" className={btn} disabled={busy || !dirty} onClick={onReset}><RotateCcw size={13} />{t('admin.site.discard')}</button>
        <button type="button" className={btnDark} disabled={busy || !dirty} onClick={onSave}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}{t('admin.site.saveTexts')}
        </button>
      </div>
    </section>
  )
}

// The default of each text in each language, shown as the placeholder: an empty field means "use this".
const DEFAULTS: Record<string, Record<string, unknown>> = { es: es as Record<string, unknown>, en: en as Record<string, unknown> }
function defaultText(lang: string, key: string): string {
  const v = DEFAULTS[lang]?.[`site.${key}`]
  return typeof v === 'string' ? v : ''
}
