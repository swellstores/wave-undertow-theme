import type { ImageData, SiteInfo, Translate } from 'ui-kit';
import { Image, safeUrl, sectionColours } from 'ui-kit';

// The opening shot: a muted, looping video the merchant uploaded to the store's files (cdn.swell.store, which the page's
// media rules allow; a link anywhere else is not shown), its poster photo underneath, and the headline set huge over a
// shade that keeps the words readable. The video plays only where the shopper hasn't asked for reduced motion (then the
// poster stays), and its pause switch (a plain checkbox, no script) puts the poster back at any time. A phone can get its
// own upright video. Without a video the poster is the hero; without either, a black band with the words alone, so a new
// store opens on something deliberate rather than an empty frame.
export const schema = {
  label: 'Video hero',
  fields: [
    { id: 'video_url', type: 'url', label: 'Video', help: 'An MP4 in your store\'s files, at cdn.swell.store.' },
    { id: 'video_phone_url', type: 'url', label: 'Phone video', help: 'An upright MP4. Optional.' },
    { id: 'poster', type: 'image', label: 'Poster photo', help: 'Shown before the video plays.' },
    { id: 'eyebrow', type: 'text', label: 'Eyebrow' },
    { id: 'heading', type: 'text', label: 'Heading', help: 'Leave empty to use the store\'s name.' },
    { id: 'text', type: 'textarea', label: 'Text' },
    { id: 'cta_label', type: 'text', label: 'Button label', default: 'Shop now' },
    { id: 'cta_href', type: 'url', label: 'Button link', default: '/products' },
    { id: 'secondary_label', type: 'text', label: 'Second button label' },
    { id: 'secondary_href', type: 'url', label: 'Second button link' },
    { id: 'height', type: 'select', label: 'Height', options: ['screen', 'tall', 'medium'], default: 'screen' },
    { id: 'position', type: 'select', label: 'Words', options: ['bottom left', 'bottom center', 'center'], default: 'bottom left' },
    { id: 'heading_size', type: 'select', label: 'Heading size', options: ['huge', 'large'], default: 'huge' },
    { id: 'shade', type: 'select', label: 'Shade over the video', options: ['medium', 'light', 'strong', 'none'], default: 'medium' },
    { id: 'pause_control', type: 'select', label: 'Pause switch', options: ['show', 'hide'], default: 'show' },
    { id: 'background_colour', type: 'color', label: 'Background color', help: 'Shown when there is no video or poster.' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
    { id: 'accent_colour', type: 'color', label: 'Button color' },
  ],
} as const;

type Props = {
  t: Translate; site?: SiteInfo; video_url?: string; video_phone_url?: string; poster?: ImageData | null; eyebrow?: string; heading?: string; text?: string;
  cta_label?: string; cta_href?: string; secondary_label?: string; secondary_href?: string; height?: string; position?: string; heading_size?: string; shade?: string;
  pause_control?: string; background_colour?: string; text_colour?: string; accent_colour?: string;
};

// A video address the page may play: https on the store's file hosts only (the strict HTML check and media-src).
const MEDIA_RE = /^https:\/\/(?:cdn\.swell\.store|cdn\.schema\.io)\/[^\s"'<>]+$/i;
const mediaUrl = (v: unknown): string | undefined => {
  const u = typeof v === 'string' ? safeUrl(v.trim()) : undefined;
  return u && MEDIA_RE.test(u) ? u : undefined;
};

// A heading's size, never wider than the page: the size asked for, or less when its longest word would not fit the
// container (about .62em a capital in the display face, generously). Never under 30px: a longer word breaks instead.
const fit = (text: string, size: string) => {
  const longest = Math.max(4, ...String(text).split(/\s+/).map((w) => w.length));
  return `max(30px, min(${size}, calc((100vw - 2 * var(--uk-gutter)) / ${(longest * 0.62).toFixed(2)})))`;
};

const HEIGHTS: Record<string, string> = { screen: 'max(560px, calc(100svh - 120px))', tall: 'clamp(520px, 78svh, 900px)', medium: 'clamp(420px, 56svh, 640px)' };
const SHADES: Record<string, string> = {
  none: 'none',
  light: 'linear-gradient(to top, rgba(0,0,0,.45), rgba(0,0,0,0) 55%)',
  medium: 'linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,.12) 60%, rgba(0,0,0,.18))',
  strong: 'linear-gradient(to top, rgba(0,0,0,.82), rgba(0,0,0,.45))',
};

export const styles = `
& .vh-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
& .vh-pause { position: absolute; inset-inline-end: clamp(12px, 2.4vw, 32px); bottom: clamp(12px, 2.4vw, 32px); z-index: 2; display: grid; place-items: center; width: 44px; height: 44px; color: var(--vh-fg); box-shadow: inset 0 0 0 2px currentColor; cursor: pointer; }
& .vh-pause input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; }
& .vh-pause:has(input:focus-visible) { outline: 2px solid currentColor; outline-offset: 3px; }
& .vh-pause:hover { background: color-mix(in srgb, currentColor 16%, transparent); }
& .vh-pause .vh-play { display: none; }
& .vh-pause:has(input:checked) .vh-play { display: block; }
& .vh-pause:has(input:checked) .vh-bars { display: none; }
& .vh:has(.vh-pause input:checked) .vh-video { visibility: hidden; }
& .vh-actions .uk-button--secondary { color: var(--vh-fg); }
@media (prefers-reduced-motion: reduce) {
  & .vh-video, & .vh-pause { display: none; }
}
@media (prefers-reduced-motion: no-preference) {
  & .vh-words > * { animation: vh-in .7s cubic-bezier(.2,.7,.2,1) both; }
  & .vh-words > :nth-child(2) { animation-delay: .08s; }
  & .vh-words > :nth-child(3) { animation-delay: .16s; }
  & .vh-words > :nth-child(4) { animation-delay: .24s; }
}
@keyframes vh-in { from { opacity: 0; transform: translateY(18px); } }
@media (max-width: 700px) {
  & .vh-actions { display: grid; grid-template-columns: minmax(0, 1fr); }
  & .vh-actions .uk-button { width: 100%; }
}
`;

export default function VideoHero(p: Props) {
  const { t, site, eyebrow, text, cta_label, secondary_label, height = 'screen', position = 'bottom left', heading_size = 'huge', shade = 'medium', pause_control = 'show' } = p;
  const clip = { video: mediaUrl(p.video_url), phone: mediaUrl(p.video_phone_url) };
  const video = clip.video;
  const poster = p.poster && typeof p.poster === 'object' && p.poster.url ? p.poster : null;
  const heading = (p.heading ?? '').trim() || site?.store.name || '';
  const own = sectionColours({ text_colour: p.text_colour, accent_colour: p.accent_colour });
  const media = !!(video || poster);
  // a dark stage on every palette, so the header's light words over it read and a video's shade matches; the merchant's
  // own background (no video or poster) brings its own readable text color
  const stage = sectionColours(media ? { text_colour: p.text_colour } : { background_colour: p.background_colour, text_colour: p.text_colour });
  const fg = stage?.color ?? '#ffffff';
  const bg = media ? '#000000' : stage?.background ?? '#0b0b0b';
  const cta = { href: safeUrl(p.cta_href), second: safeUrl(p.secondary_href) };
  const centred = position === 'center' || position === 'bottom center';
  const h1 = site?.page.kind === 'home';
  const big = fit(heading, heading_size === 'huge' ? 'clamp(48px, 13.5vw, 232px)' : 'clamp(40px, 8.5vw, 136px)');
  return (
    <section
      className="vh"
      style={{
        position: 'relative', display: 'grid', minHeight: HEIGHTS[height] ?? HEIGHTS.screen, padding: 0, overflow: 'hidden', isolation: 'isolate', background: bg, color: fg,
        '--vh-fg': fg,
        '--uk-color-accent': own && p.accent_colour ? own['--uk-color-accent'] : media ? '#ffffff' : 'var(--uk-color-highlight)',
        '--uk-color-on-accent': own && p.accent_colour ? own['--uk-color-on-accent'] : '#000000',
      }}
    >
      {media ? (
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1 }}>
          {poster ? <div className="uk-media" style={{ position: 'absolute', inset: 0, borderRadius: 0, background: 'transparent' }}><Image image={poster} alt="" sizes="100vw" priority /></div> : null}
          {video ? (
            <video className="vh-video" autoPlay muted loop playsInline preload="auto" poster={poster ? poster.url : undefined} tabIndex={-1}>
              {clip.phone ? <source src={clip.phone} type="video/mp4" media="(max-width: 700px)" /> : null}
              <source src={clip.video} type="video/mp4" />
            </video>
          ) : null}
          <div style={{ position: 'absolute', inset: 0, background: SHADES[shade] ?? SHADES.medium }} />
        </div>
      ) : (
        <p aria-hidden="true" className="uk-title" style={{ position: 'absolute', insetInlineEnd: '-0.04em', bottom: '-0.18em', zIndex: -1, margin: 0, fontFamily: 'var(--uk-font-heading)', fontWeight: 700, fontSize: 'clamp(160px, 34vw, 560px)', lineHeight: 0.8, textTransform: 'uppercase', WebkitTextFillColor: 'transparent', WebkitTextStroke: '2px color-mix(in srgb, currentColor 24%, transparent)', whiteSpace: 'nowrap', pointerEvents: 'none' }}>
          {heading.slice(0, 1)}
        </p>
      )}
      <div className="uk-container uk-container--wide" style={{ alignSelf: position === 'center' ? 'center' : 'end', width: '100%', padding: `clamp(96px, 14vh, 160px) var(--uk-gutter) clamp(36px, 6vh, 72px)`, textAlign: centred ? 'center' : 'start' }}>
        <div className="vh-words" style={{ display: 'grid', gap: 'clamp(14px, 2vw, 24px)', justifyItems: centred ? 'center' : 'start', maxWidth: centred ? undefined : 'min(1100px, 100%)', marginInline: centred ? 'auto' : undefined }}>
          {eyebrow ? (
            <p style={{ display: 'inline-flex', alignItems: 'center', gap: 10, margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13, fontWeight: 700, letterSpacing: '.18em', textTransform: 'uppercase' }}>
              <span aria-hidden="true" style={{ width: 10, height: 10, background: 'var(--uk-color-highlight)', boxShadow: media ? 'none' : '0 0 0 2px currentColor' }} />
              {eyebrow}
            </p>
          ) : null}
          {heading && h1 ? <h1 className="uk-heading" style={{ margin: 0, overflowWrap: 'anywhere', fontSize: big, lineHeight: 0.86, letterSpacing: '-.005em', color: fg, textWrap: 'balance' }}>{heading}</h1> : null}
          {heading && !h1 ? <h2 className="uk-heading" style={{ margin: 0, overflowWrap: 'anywhere', fontSize: big, lineHeight: 0.86, letterSpacing: '-.005em', color: fg, textWrap: 'balance' }}>{heading}</h2> : null}
          {text ? <p style={{ maxWidth: 520, margin: 0, fontSize: 'clamp(16px, 1.4vw, 19px)', lineHeight: 1.5, opacity: 0.92 }}>{text}</p> : null}
          {(cta_label && cta.href) || (secondary_label && cta.second) ? (
            <div className="vh-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6, justifyContent: centred ? 'center' : undefined }}>
              {cta_label && cta.href ? <a className="uk-button uk-button--primary" href={cta.href}>{cta_label}</a> : null}
              {secondary_label && cta.second ? <a className="uk-button uk-button--secondary" href={cta.second}>{secondary_label}</a> : null}
            </div>
          ) : null}
        </div>
      </div>
      {video && pause_control !== 'hide' && t('video.pause') ? (
        <label className="vh-pause">
          <input type="checkbox" />
          <span className="uk-visually-hidden">{t('video.pause')}</span>
          <svg className="vh-bars" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" /></svg>
          <svg className="vh-play" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2.5l10 5.5-10 5.5z" fill="currentColor" /></svg>
        </label>
      ) : null}
    </section>
  );
}
