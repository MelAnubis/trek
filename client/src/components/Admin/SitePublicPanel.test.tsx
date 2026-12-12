// FE-ADMIN-SITE-001 … — Administración → «Sitio público»
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '../../../tests/helpers/render'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../../../tests/helpers/msw/server'
import { resetAllStores } from '../../../tests/helpers/store'
import SitePublicPanel from './SitePublicPanel'

function panel(overrides = {}) {
  return {
    routes: [
      { id: 1, title: 'Ruta A', owner: 'ana', cycling: true, start_date: null, published_at: 1, ordered: true },
      { id: 2, title: 'Ruta B', owner: 'ana', cycling: false, start_date: null, published_at: 2, ordered: false },
    ],
    candidates: [{ id: 3, title: 'Viaje privado', owner: 'ana' }],
    journals: [{ id: 9, title: 'Diario', owner: 'ana', site_journal: false, published_posts: 2 }],
    stories: [],
    hero: null,
    hero_active: false,
    texts: { es: { joinTitle: 'Título nuevo' } },
    text_keys: ['emptyHero', 'routesSub', 'storiesSub', 'joinTitle', 'joinText', 'footerNote'],
    text_langs: ['es', 'en'],
    ...overrides,
  }
}

let calls: { url: string; body: unknown }[] = []

beforeEach(() => {
  resetAllStores()
  calls = []
  const record = async ({ request }: { request: Request }) => {
    calls.push({ url: new URL(request.url).pathname, body: await request.json() })
    return HttpResponse.json({ ok: true, texts: {} })
  }
  server.use(
    http.get('/api/site/admin', () => HttpResponse.json(panel())),
    http.put('/api/site/admin/routes/order', record),
    http.put('/api/site/admin/routes/:id', record),
    http.put('/api/site/admin/hero', record),
    http.put('/api/site/admin/texts', record),
    http.put('/api/site/journals/:id', record),
  )
})
afterEach(() => { server.resetHandlers() })

describe('SitePublicPanel', () => {
  it('FE-ADMIN-SITE-001: lists the public routes in order and moves one down', async () => {
    const user = userEvent.setup()
    render(<SitePublicPanel />)
    const rows = await screen.findAllByTestId('site-admin-route')
    expect(rows.map(r => within(r).getByText(/Ruta/).textContent)).toEqual(['Ruta A', 'Ruta B'])
    await user.click(within(rows[0]).getByRole('button', { name: /Bajar|Move down/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/routes/order', body: { ids: [2, 1] } }))
  })

  it('FE-ADMIN-SITE-002: removes a route, publishes another and ticks a journey for «Relatos»', async () => {
    const user = userEvent.setup()
    render(<SitePublicPanel />)
    const rows = await screen.findAllByTestId('site-admin-route')
    await user.click(within(rows[1]).getByRole('button', { name: /Quitar|Remove/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/routes/2', body: { public: false } }))

    await user.selectOptions(screen.getByRole('combobox', { name: /Publicar otro viaje|Publish another trip/ }), '3')
    await user.click(screen.getByRole('button', { name: /^(Publicar|Publish)$/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/routes/3', body: { public: true } }))

    await user.click(screen.getByRole('checkbox', { name: /Diario/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/journals/9', body: { on: true } }))
  })

  it('FE-ADMIN-SITE-003: pins a route on the cover', async () => {
    const user = userEvent.setup()
    render(<SitePublicPanel />)
    await screen.findAllByTestId('site-admin-route')
    await user.selectOptions(screen.getByRole('combobox', { name: /^(Portada|Cover)$/ }), 'route:1')
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/hero', body: { hero: 'route:1' } }))
  })

  it('FE-ADMIN-SITE-004: texts show the saved value, the usual one as placeholder, and save together', async () => {
    const user = userEvent.setup()
    render(<SitePublicPanel />)
    const joinEs = await screen.findByRole('textbox', { name: /(Banda de registro: título|Sign-up band: title) \(Español\)/ })
    expect(joinEs).toHaveValue('Título nuevo')
    const subEn = screen.getByRole('textbox', { name: /(Subtítulo de «Rutas»|“Routes” subtitle) \(English\)/ })
    expect(subEn).toHaveAttribute('placeholder', 'Every route, by its profile. The sticker marks where the fun starts.')
    const save = screen.getByRole('button', { name: /Guardar textos|Save texts/ })
    expect(save).toBeDisabled()
    await user.type(subEn, 'Hand-picked')
    await user.click(save)
    await waitFor(() => expect(calls).toContainEqual({
      url: '/api/site/admin/texts',
      body: { texts: { es: { joinTitle: 'Título nuevo' }, en: { routesSub: 'Hand-picked' } } },
    }))
  })
})
