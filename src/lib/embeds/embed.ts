/**
 * Turns a pasted creative link into something viewable in the portal.
 *
 * Embeds are only produced for known providers, and the embed URL is rebuilt from the parsed
 * id (never the raw input), so a pasted link cannot inject an arbitrary page into an iframe.
 * Anything else is shown as a plain "Open link" card.
 */

export type EmbedKind =
  'youtube' | 'vimeo' | 'drive' | 'instagram' | 'facebook' | 'loom' | 'image' | 'video' | 'link'

export interface Embed {
  kind: EmbedKind
  /** Provider name shown on the card. */
  provider: string
  /** iframe src (youtube, vimeo, drive, instagram, facebook, loom) or media src (image, video). */
  src: string | null
  /** Width / height of the player box. */
  aspect: 'video' | 'vertical' | 'square'
  /** The original link, for "Open" buttons. */
  href: string
}

/** True for absolute http(s) URLs. */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

const ID = /^[A-Za-z0-9_-]{3,64}$/
const host = (url: URL) => url.hostname.toLowerCase().replace(/^(www\.|m\.)/, '')
const segments = (url: URL) => url.pathname.split('/').filter(Boolean)
const safeId = (value: string | null | undefined) => (value && ID.test(value) ? value : null)

function youtube(url: URL): Embed | null {
  const h = host(url)
  const seg = segments(url)
  let id: string | null = null
  let vertical = false
  if (h === 'youtu.be') id = safeId(seg[0])
  else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
    if (seg[0] === 'watch') id = safeId(url.searchParams.get('v'))
    else if (seg[0] === 'shorts') {
      id = safeId(seg[1])
      vertical = true
    } else if (seg[0] === 'embed' || seg[0] === 'live') id = safeId(seg[1])
  }
  if (!id) return null
  return {
    kind: 'youtube',
    provider: 'YouTube',
    src: `https://www.youtube-nocookie.com/embed/${id}`,
    aspect: vertical ? 'vertical' : 'video',
    href: url.href,
  }
}

function vimeo(url: URL): Embed | null {
  const h = host(url)
  if (h !== 'vimeo.com' && h !== 'player.vimeo.com') return null
  const id = segments(url).find((s) => /^\d{5,12}$/.test(s))
  return id
    ? {
        kind: 'vimeo',
        provider: 'Vimeo',
        src: `https://player.vimeo.com/video/${id}`,
        aspect: 'video',
        href: url.href,
      }
    : null
}

function drive(url: URL): Embed | null {
  if (host(url) !== 'drive.google.com') return null
  const seg = segments(url)
  const fileIndex = seg.indexOf('d')
  const id = safeId(seg[0] === 'file' && fileIndex === 1 ? seg[2] : url.searchParams.get('id'))
  return id
    ? {
        kind: 'drive',
        provider: 'Google Drive',
        src: `https://drive.google.com/file/d/${id}/preview`,
        aspect: 'video',
        href: url.href,
      }
    : null
}

function instagram(url: URL): Embed | null {
  if (host(url) !== 'instagram.com') return null
  const seg = segments(url)
  const i = seg.findIndex((s) => s === 'p' || s === 'reel' || s === 'reels' || s === 'tv')
  const code = i >= 0 ? safeId(seg[i + 1]) : null
  if (!code) return null
  const type = seg[i] === 'p' ? 'p' : seg[i] === 'tv' ? 'tv' : 'reel'
  return {
    kind: 'instagram',
    provider: 'Instagram',
    src: `https://www.instagram.com/${type}/${code}/embed/`,
    aspect: 'vertical',
    href: url.href,
  }
}

function facebook(url: URL): Embed | null {
  const h = host(url)
  if (h !== 'facebook.com' && h !== 'fb.watch' && h !== 'business.facebook.com') return null
  const path = url.pathname
  const isVideo =
    h === 'fb.watch' || /\/(videos|reel|watch)\b/.test(path) || url.searchParams.has('v')
  // Facebook's own plugin endpoints take the original link as a parameter.
  const clean = new URL(url.href)
  clean.hash = ''
  const plugin = isVideo ? 'video' : 'post'
  return {
    kind: 'facebook',
    provider: 'Facebook',
    src: `https://www.facebook.com/plugins/${plugin}.php?href=${encodeURIComponent(clean.href)}&show_text=false`,
    aspect: isVideo ? 'video' : 'square',
    href: url.href,
  }
}

function loom(url: URL): Embed | null {
  if (host(url) !== 'loom.com') return null
  const seg = segments(url)
  const id = seg[0] === 'share' || seg[0] === 'embed' ? safeId(seg[1]) : null
  return id
    ? {
        kind: 'loom',
        provider: 'Loom',
        src: `https://www.loom.com/embed/${id}`,
        aspect: 'video',
        href: url.href,
      }
    : null
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)$/i
const VIDEO_EXT = /\.(mp4|webm|mov|m4v)$/i

function directFile(url: URL): Embed | null {
  if (url.protocol !== 'https:') return null
  if (IMAGE_EXT.test(url.pathname))
    return { kind: 'image', provider: host(url), src: url.href, aspect: 'square', href: url.href }
  if (VIDEO_EXT.test(url.pathname))
    return { kind: 'video', provider: host(url), src: url.href, aspect: 'video', href: url.href }
  return null
}

/** Viewable form of a link. Unknown or invalid links become a plain link card. */
export function toEmbed(raw: string): Embed {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return { kind: 'link', provider: 'Link', src: null, aspect: 'video', href: raw }
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:')
    return { kind: 'link', provider: 'Link', src: null, aspect: 'video', href: '#' }
  return (
    youtube(url) ??
    vimeo(url) ??
    drive(url) ??
    instagram(url) ??
    facebook(url) ??
    loom(url) ??
    directFile(url) ?? {
      kind: 'link',
      provider: host(url),
      src: null,
      aspect: 'video',
      href: url.href,
    }
  )
}
