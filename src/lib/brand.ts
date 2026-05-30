/**
 * Brand-level external links. Centralised so they're easy to swap once the
 * product domain is provisioned. Points at the developer's GitHub Pages
 * site until citely.app (or equivalent) is live.
 */
const DEV_SITE = 'https://anasvakyathodi.github.io/'

export const BRAND_LINKS = {
  homepage: DEV_SITE,
  readme: DEV_SITE,
  privacy: 'https://anasvakyathodi.github.io/citely/privacy.html',
} as const
