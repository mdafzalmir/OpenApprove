import { describe, expect, it } from 'vitest'

import { isHttpUrl, toEmbed } from './embed'

describe('toEmbed', () => {
  it('embeds YouTube watch, short links and Shorts (privacy-enhanced domain)', () => {
    expect(toEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10').src).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    )
    expect(toEmbed('https://youtu.be/dQw4w9WgXcQ').src).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    )
    const short = toEmbed('https://youtube.com/shorts/abcDEF12345')
    expect(short).toMatchObject({ kind: 'youtube', aspect: 'vertical' })
  })

  it('embeds Google Drive files with the preview player', () => {
    expect(toEmbed('https://drive.google.com/file/d/1AbC_dEf-123/view?usp=sharing').src).toBe(
      'https://drive.google.com/file/d/1AbC_dEf-123/preview',
    )
    expect(toEmbed('https://drive.google.com/open?id=1AbC_dEf-123').kind).toBe('drive')
  })

  it('embeds Instagram reels and posts', () => {
    expect(toEmbed('https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=x').src).toBe(
      'https://www.instagram.com/reel/C1a2B3c4D5e/embed/',
    )
    expect(toEmbed('https://instagram.com/p/C1a2B3c4D5e').src).toBe(
      'https://www.instagram.com/p/C1a2B3c4D5e/embed/',
    )
  })

  it('embeds Vimeo, Loom and Facebook videos', () => {
    expect(toEmbed('https://vimeo.com/123456789').src).toBe(
      'https://player.vimeo.com/video/123456789',
    )
    expect(toEmbed('https://www.loom.com/share/abc123def456').src).toBe(
      'https://www.loom.com/embed/abc123def456',
    )
    const fb = toEmbed('https://www.facebook.com/acme/videos/1234567890/')
    expect(fb.kind).toBe('facebook')
    expect(fb.src).toContain(
      'plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Facme%2Fvideos%2F1234567890%2F',
    )
  })

  it('shows direct https images and videos, everything else as a link', () => {
    expect(toEmbed('https://cdn.example.com/a/b.PNG').kind).toBe('image')
    expect(toEmbed('https://cdn.example.com/clip.mp4').kind).toBe('video')
    expect(toEmbed('https://www.dropbox.com/s/xyz/folder').kind).toBe('link')
    expect(toEmbed('not a url').src).toBeNull()
  })

  it('never builds an iframe from an unsafe id', () => {
    expect(toEmbed('https://www.youtube.com/watch?v=<script>').kind).toBe('link')
    expect(toEmbed('javascript:alert(1)').href).toBe('#')
  })
})

describe('isHttpUrl', () => {
  it('accepts only http(s)', () => {
    expect(isHttpUrl('https://a.b/c')).toBe(true)
    expect(isHttpUrl('ftp://a.b')).toBe(false)
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
  })
})
