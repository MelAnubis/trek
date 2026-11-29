/**
 * Colota setup (5.9.1): the device's `colota://setup` link as a QR to scan
 * with the phone's camera, a button that opens it when Trek is already open
 * on that phone, and the link itself to copy — in three modes: a batch every
 * minute (the default, light on the battery), detailed (a fix every 3 s, still
 * sent once a minute) or live, each fix as it comes.
 * Shown only beside a token just made: the link carries that token, so it is
 * as secret as the token, and the QR is drawn here in the browser — the
 * token never leaves it.
 */
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Smartphone } from 'lucide-react'
import { useTranslation } from '../../i18n'
import { CopyField } from './CopyField'
import { colotaSetupLink, type ColotaMode } from './trackingModel'

const MODES: ColotaMode[] = ['batch', 'detail', 'live']

export function ColotaSetup({ endpoint, token, deviceName }: { endpoint: string; token: string; deviceName?: string }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<ColotaMode>('batch')
  const link = colotaSetupLink(endpoint, token, deviceName, mode)
  const [svg, setSvg] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    QRCode.toString(link, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
      .then(s => { if (alive) setSvg(s) })
      .catch(() => { if (alive) setSvg(null) })
    return () => { alive = false }
  }, [link])

  return (
    <div className="space-y-2" data-testid="colota-setup">
      <div className="text-xs font-semibold ![color:var(--text-primary)]">{t('tracking.colota.title')}</div>
      <div role="radiogroup" aria-label={t('tracking.colota.mode')} className="inline-flex rounded-lg p-0.5 ![background:var(--bg-tertiary)]">
        {MODES.map(m => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} data-testid={`colota-mode-${m}`}
            className="px-3 py-1 rounded-md text-xs font-medium"
            style={mode === m ? { background: 'var(--bg-card)', color: 'var(--text-primary)' } : { color: 'var(--text-muted)' }}>
            {t(`tracking.colota.mode.${m}`)}
          </button>
        ))}
      </div>
      <div className="text-xs ![color:var(--text-muted)]">{t(`tracking.colota.hint.${mode}`)}</div>
      {svg && (
        <div role="img" aria-label={t('tracking.colota.qr')} data-testid="colota-qr"
          className="w-44 h-44 p-2 rounded-lg bg-white [&>svg]:w-full [&>svg]:h-full"
          dangerouslySetInnerHTML={{ __html: svg }} />
      )}
      <div className="flex items-center gap-2 flex-wrap">
        <a href={link} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ![background:var(--accent)] ![color:white]">
          <Smartphone className="w-3.5 h-3.5" /> {t('tracking.colota.open')}
        </a>
      </div>
      <CopyField value={link} label={t('tracking.colota.copy')} mono testId="colota-link" />
    </div>
  )
}
