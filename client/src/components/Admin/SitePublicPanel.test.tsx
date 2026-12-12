// FE-ADMIN-SITE-001 … — Administración → «Sitio público»
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '../../../tests/helpers/render'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../../../tests/helpers/msw/server'
import { resetAllStores } from '../../../tests/helpers/store'
import SitePublicPanel from './SitePublicPanel'

/** A route with no public version of its own: the trip's title, a private note as description. */
function own(title: string) {
  return {
    slug: null, site_title: null, site_description: null, site_cover: null,
    trip_title: title, trip_description: 'Nota interna', trip_cover: null,
    state: 'published', publish_at: null,
  }
}

function panel(overrides = {}) {
  return {
    routes: [
      { id: 1, title: 'Ruta A', owner: 'ana', cycling: true, start_date: null, published_at: 1, ordered: true, ...own('Ruta A') },
      { id: 2, title: 'Ruta B', owner: 'ana', cycling: false, start_date: null, published_at: 2, ordered: false, ...own('Ruta B') },
    ],
    scheduled: [],
    drafts: [],
    pages: [],
    page_candidates: [],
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
    http.put('/api/site/admin/routes/:id/public-version', record),
    http.put('/api/site/admin/routes/:id/state', record),
    http.put('/api/site/admin/pages/order', record),
    http.put('/api/site/admin/pages/:id', record),
    http.delete('/api/site/admin/pages/:id', ({ request }) => { calls.push({ url: new URL(request.url).pathname, body: null }); return HttpResponse.json({ ok: true }) }),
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

  it('FE-ADMIN-SITE-005: edits a route\'s public version — the trip\'s own in grey, a warning while its description shows, the address from the title', async () => {
    const user = userEvent.setup()
    render(<SitePublicPanel />)
    const rows = await screen.findAllByTestId('site-admin-route')
    await user.click(within(rows[0]).getByRole('button', { name: /Versión pública|Public version/ }))
    const form = within(rows[0]).getByRole('form', { name: /Versión pública|Public version/ })
    const title = within(form).getByLabelText(/Título público|Public title/)
    expect(title).toHaveAttribute('placeholder', 'Ruta A')
    expect(within(form).getByLabelText(/Texto público|Public text/)).toHaveAttribute('placeholder', 'Nota interna')
    expect(within(form).getByText(/descripción del viaje|trip’s description/)).toBeInTheDocument()

    await user.type(title, 'Circular de Arévalo')
    await user.type(within(form).getByLabelText(/Texto público|Public text/), 'Tres días.')
    await user.click(within(form).getByRole('button', { name: /Desde el título|From the title/ }))
    expect(within(form).getByLabelText(/Dirección|Address/)).toHaveValue('circular-de-arevalo')
    await user.click(within(form).getByRole('button', { name: /Guardar versión pública|Save public version/ }))
    await waitFor(() => expect(calls).toContainEqual({
      url: '/api/site/admin/routes/1/public-version',
      body: { title: 'Circular de Arévalo', description: 'Tres días.', cover: '', slug: 'circular-de-arevalo' },
    }))
  })

  it('FE-ADMIN-SITE-006: drafts and scheduled routes — preview, publish now, schedule, back to draft, a trip added as a draft', async () => {
    const user = userEvent.setup()
    const at = Date.now() + 3 * 24 * 3600 * 1000
    server.use(http.get('/api/site/admin', () => HttpResponse.json(panel({
      scheduled: [{ id: 4, title: 'Ruta programada', owner: 'ana', cycling: false, start_date: null, published_at: at, ordered: false, ...own('Ruta programada'), state: 'scheduled', publish_at: at }],
      drafts: [{ id: 5, title: 'Ruta en borrador', owner: 'ana', cycling: false, start_date: null, published_at: null, ordered: false, ...own('Ruta en borrador'), state: 'draft', publish_at: null }],
    }))))
    render(<SitePublicPanel />)
    const rows = await screen.findAllByTestId('site-admin-pending')
    expect(rows).toHaveLength(2)
    expect(within(rows[0]).getByText(/^(Programada|Scheduled)$/)).toBeInTheDocument()
    expect(within(rows[1]).getByText(/^(Borrador|Draft)$/)).toBeInTheDocument()
    expect(within(rows[1]).getByRole('link', { name: /Vista previa|Preview/ })).toHaveAttribute('href', '/rutas/5/vista-previa')

    await user.click(within(rows[1]).getByRole('button', { name: /Publicar ahora|Publish now/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/routes/5/state', body: { state: 'published' } }))

    await user.click(within(rows[0]).getByRole('button', { name: /Pasar a borrador|Back to draft/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/routes/4/state', body: { state: 'draft' } }))

    // Programar el borrador: la fecha propuesta es mañana a las 9:00.
    await user.click(within(rows[1]).getByRole('button', { name: /Programar publicación|Schedule publication/ }))
    const form = await within(rows[1]).findByRole('form', { name: /Programar publicación|Schedule publication/ })
    const input = within(form).getByLabelText(/Publicar el|Publish on/) as HTMLInputElement
    expect(input.value).toMatch(/T09:00$/)
    await user.click(within(form).getByRole('button', { name: /^(Programar|Schedule)$/ }))
    await waitFor(() => expect(calls.find(c => c.url === '/api/site/admin/routes/5/state' && (c.body as any).state === 'scheduled')).toBeTruthy())
    const sent = calls.find(c => (c.body as any).state === 'scheduled')!.body as { at: number }
    expect(new Date(sent.at).getHours()).toBe(9)
    expect(sent.at).toBeGreaterThan(Date.now())

    await user.selectOptions(screen.getByRole('combobox', { name: /Publicar otro viaje|Publish another trip/ }), '3')
    await user.click(screen.getByRole('button', { name: /Como borrador|As a draft/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/routes/3/state', body: { state: 'draft' } }))
  })

  it('FE-ADMIN-SITE-007: pages — turn a post into a page with an address from its title, take one out of the menu, reorder, remove; links to write it in the blog', async () => {
    const user = userEvent.setup()
    server.use(http.get('/api/site/admin', () => HttpResponse.json(panel({
      pages: [
        { post_id: 'p1', slug: 'quienes-somos', in_menu: true, title: 'Quiénes somos', status: 'published', journey_id: 8, journey_title: 'Web' },
        { post_id: 'p2', slug: 'contacto', in_menu: true, title: 'Contacto', status: 'draft', journey_id: 8, journey_title: 'Web' },
      ],
      page_candidates: [{ post_id: 'p3', title: 'Cómo funciona', status: 'published', journey_id: 8, journey_title: 'Web' }],
    }))))
    render(<SitePublicPanel />)
    const rows = await screen.findAllByTestId('site-admin-page')
    expect(within(rows[0]).getByRole('link', { name: /Escribir en el blog|Write in the blog/ })).toHaveAttribute('href', '/journey/8/blog/p1')
    expect(within(rows[0]).getByRole('link', { name: /^(Ver|View)/ })).toHaveAttribute('href', '/paginas/quienes-somos')
    // Sin publicar: no hay enlace a la web.
    expect(within(rows[1]).queryByRole('link', { name: /^(Ver|View)/ })).toBeNull()
    expect(within(rows[1]).getByText(/Sin publicar|Not published/)).toBeInTheDocument()

    await user.click(within(rows[0]).getByRole('checkbox', { name: /En el menú|In the menu/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/pages/p1', body: { in_menu: false } }))
    await user.click(within(rows[0]).getByRole('button', { name: /Bajar|Move down/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/pages/order', body: { ids: ['p2', 'p1'] } }))
    await user.click(within(rows[1]).getByRole('button', { name: /^(Quitar|Remove)$/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/pages/p2', body: null }))

    await user.selectOptions(screen.getByRole('combobox', { name: /Convertir un post en página|Turn a post into a page/ }), 'p3')
    const section = screen.getByRole('region', { name: /^(Páginas|Pages)$/ })
    const slug = within(section).getAllByRole('textbox', { name: /Dirección de la página|Page address/ }).at(-1)!
    expect(slug).toHaveValue('como-funciona')
    await user.click(within(section).getByRole('button', { name: /Hacer página|Make it a page/ }))
    await waitFor(() => expect(calls).toContainEqual({ url: '/api/site/admin/pages/p3', body: { slug: 'como-funciona' } }))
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
