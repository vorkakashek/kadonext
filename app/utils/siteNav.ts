/** Primary site routes + Page Canvas frames (spec §9.2). */

import type { LocaleCode } from '~/generated/locales/manifest'
import type { HomeSectionId } from './homeSections'
import { baseRoutePath } from './localeRouting'

export type SiteNavFrameKind = 'page'

export interface SiteNavPreviewSet {
  /** Static color viewport shot (desktop). */
  desktop: string
  /** Baked grayscale sibling for `desktop`. */
  desktopBw: string
  /** Phone viewport color shot. */
  mobile: string
  /** Baked grayscale sibling for `mobile`. */
  mobileBw: string
}

export interface SiteNavFrame {
  id: string
  kind: SiteNavFrameKind
  /** Route for page frames. */
  to: string
  /** Optional in-page destination, intentionally kept out of the URL. */
  section?: HomeSectionId
  labelKey: string
  blurbKey: string
  locale?: LocaleCode
  /** Preview motif class key for CSS miniature (fallback if shot missing). */
  motif: 'home' | 'projects' | 'services' | 'about' | 'contact'
  /** Locale-specific viewport shots used by Page Canvas. */
  previews: Record<LocaleCode, SiteNavPreviewSet>
}

/** Header shortcuts (subset). */
export const headerLinks = [
  { labelKey: 'navigation.header.projects', to: '/projects' },
  { labelKey: 'navigation.header.services', to: '/services' },
  { labelKey: 'navigation.header.contact', to: '/', section: 'contact' },
] as const

/** Full Page Canvas — link list + hover preview. */
export const canvasFrames: SiteNavFrame[] = [
  {
    id: 'home',
    kind: 'page',
    to: '/',
    labelKey: 'navigation.frames.home.label',
    blurbKey: 'navigation.frames.home.blurb',
    motif: 'home',
    previews: previewSet('home'),
  },
  {
    id: 'projects',
    kind: 'page',
    to: '/projects',
    labelKey: 'navigation.frames.projects.label',
    blurbKey: 'navigation.frames.projects.blurb',
    motif: 'projects',
    previews: previewSet('projects'),
  },
  {
    id: 'services',
    kind: 'page',
    to: '/services',
    labelKey: 'navigation.frames.services.label',
    blurbKey: 'navigation.frames.services.blurb',
    motif: 'services',
    previews: previewSet('services'),
  },
  {
    id: 'prices',
    kind: 'page',
    to: '/',
    section: 'project-formats',
    labelKey: 'navigation.frames.prices.label',
    blurbKey: 'navigation.frames.prices.blurb',
    motif: 'services',
    previews: previewSet('prices', 'services'),
  },
  {
    id: 'about',
    kind: 'page',
    to: '/',
    section: 'about',
    labelKey: 'navigation.frames.about.label',
    blurbKey: 'navigation.frames.about.blurb',
    motif: 'about',
    previews: previewSet('about'),
  },
  {
    id: 'design-engineer',
    kind: 'page',
    to: '/design-engineer',
    locale: 'ru',
    labelKey: 'navigation.frames.designEngineer.label',
    blurbKey: 'navigation.frames.designEngineer.blurb',
    motif: 'about',
    previews: previewSet('design-engineer'),
  },
  {
    id: 'product-designer',
    kind: 'page',
    to: '/product-designer',
    locale: 'ru',
    labelKey: 'navigation.frames.productDesigner.label',
    blurbKey: 'navigation.frames.productDesigner.blurb',
    motif: 'about',
    previews: previewSet('product-designer'),
  },
  {
    id: 'contact',
    kind: 'page',
    to: '/',
    section: 'contact',
    labelKey: 'navigation.frames.contact.label',
    blurbKey: 'navigation.frames.contact.blurb',
    motif: 'contact',
    previews: previewSet('contact'),
  },
]

function previewSet(id: string, mobileId = id): Record<LocaleCode, SiteNavPreviewSet> {
  const paths = (prefix: string): SiteNavPreviewSet => ({
    desktop: `${prefix}/${id}.jpg`,
    desktopBw: `${prefix}/${id}-bw.jpg`,
    mobile: `${prefix}/${mobileId}-m.jpg`,
    mobileBw: `${prefix}/${mobileId}-m-bw.jpg`,
  })

  return {
    ru: paths('/previews'),
    en: paths('/previews/en'),
  }
}

export function matchFramePath(path: string): string {
  const clean = baseRoutePath(path)
  const exact = canvasFrames.find((f) => !f.section && clean === f.to)
  if (exact) return exact.id
  if (clean === '/') return 'home'
  const pathOnly = clean.split('#', 1)[0] || '/'
  const hit = canvasFrames.find((f) => (
    !f.to.includes('#')
    && f.to !== '/'
    && pathOnly.startsWith(`${f.to}/`)
  ))
  return hit?.id ?? 'home'
}
