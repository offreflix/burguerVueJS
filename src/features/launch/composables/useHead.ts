import { onBeforeUnmount, toValue, watchEffect, type MaybeRefOrGetter } from 'vue'
import { APP_NAME } from '@/config'

export interface HeadInput {
  title?: string
  description?: string
  /** Caminho canônico (ex.: `/inicio`); combinado com `VITE_PUBLIC_URL` se existir. */
  canonical?: string
  noindex?: boolean
  image?: string
}

const MANAGED = 'data-head'

function setMeta(attr: 'name' | 'property', key: string, content: string | undefined): void {
  const sel = `meta[${attr}="${key}"]`
  let el = document.head.querySelector<HTMLMetaElement>(sel)
  if (content === undefined) {
    if (el?.hasAttribute(MANAGED)) el.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    el.setAttribute(MANAGED, '')
    document.head.appendChild(el)
  }
  el.content = content
}

function setCanonical(href: string | undefined): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

export function absoluteUrl(path: string): string {
  const base = (import.meta.env.VITE_PUBLIC_URL as string | undefined) || window.location.origin
  return new URL(path, base.startsWith('http') ? base : `https://${base}`).toString()
}

/** Aplica title/meta (description, OG, Twitter, robots, canonical) no `<head>`. Sem scripts inline (CSP). */
export function applyHead(input: HeadInput): void {
  const title = input.title ? `${input.title} | ${APP_NAME}` : APP_NAME
  document.title = title
  setMeta('name', 'description', input.description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', input.description)
  setMeta('name', 'twitter:title', title)
  setMeta('name', 'twitter:description', input.description)
  if (input.image) {
    setMeta('property', 'og:image', input.image)
    setMeta('name', 'twitter:image', input.image)
  }
  setMeta('name', 'robots', input.noindex ? 'noindex,nofollow' : undefined)
  setCanonical(input.canonical ? absoluteUrl(input.canonical) : undefined)
}

/** Composable por rota/página. Reativo; ao desmontar, remove robots/canonical gerenciados. */
export function useHead(input: MaybeRefOrGetter<HeadInput>): void {
  watchEffect(() => applyHead(toValue(input)))
  onBeforeUnmount(() => {
    setMeta('name', 'robots', undefined)
    setCanonical(undefined)
  })
}
