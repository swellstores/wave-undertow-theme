import type { CollectionData, ImageData, SiteInfo, Translate } from 'ui-kit';
import { safeUrl, sectionColours } from 'ui-kit';

// A band of words that scrolls sideways, as a ticker over the header or a loud divider between sections. The words are
// the merchant's own, the store-wide announcement, or the store's categories as links (Swell data, so a new store's band
// is true from the first day). The band moves only where the shopper hasn't asked for reduced motion; it stops while
// pointed at or while a link in it has focus, and its pause switch (a plain checkbox, no script) stops it for good.
// Without motion it is a still band of the same words, cut at the screen's edge.
//   How it moves: the words are repeated until each half of the track is wider than a wide screen (estimated from the
//   characters at the band's largest size), then the track slides by half its width and starts again, so the loop has no
//   seam. The first run of words is what screen readers and keyboards get; the repeats are hidden from them.
//   Right to left, it starts at the right and direction and tilt are the reading direction's. Outlined words there have the
//   band's color inside instead of nothing: Arabic letters overlap where they join, and their inner lines would show.
export const schema = {
  label: 'Marquee',
  fields: [
    { id: 'source', type: 'select', label: 'Words', options: ['text', 'categories', 'announcement', 'store name'], default: 'text' },
    {
      id: 'items', type: 'list', label: 'Text words', help: 'Used when the words come from text.', max: 12,
      item: [
        { id: 'text', type: 'text', label: 'Text', help: 'With a logo, use the logo\'s name.' },
        { id: 'image', type: 'image', label: 'Logo', help: 'Shown instead of the text.' },
        { id: 'link', type: 'url', label: 'Link' },
      ],
      default: [{ text: 'New arrivals', link: '/products?sort=newest' }, { text: 'Shop all', link: '/products' }],
    },
    { id: 'collections', type: 'collection_list', label: 'Categories', help: 'Categories shown in the band.', max: 12, default: { from: 'top', limit: 8 } },
    { id: 'size', type: 'select', label: 'Size', options: ['ticker', 'medium', 'large', 'huge'], default: 'large' },
    { id: 'type', type: 'select', label: 'Type', options: ['display', 'mono'], default: 'display' },
    { id: 'outline', type: 'select', label: 'Outlined words', options: ['none', 'alternate', 'all'], default: 'alternate' },
    { id: 'separator', type: 'select', label: 'Between words', options: ['star', 'slash', 'dot', 'dash', 'none'], default: 'star' },
    { id: 'tone', type: 'select', label: 'Colors', options: ['black', 'acid', 'white'], default: 'black' },
    { id: 'speed', type: 'select', label: 'Speed', options: ['slow', 'medium', 'fast'], default: 'medium' },
    { id: 'direction', type: 'select', label: 'Direction', options: ['left', 'right'], default: 'left' },
    { id: 'tilt', type: 'select', label: 'Tilt', options: ['none', 'up', 'down'], default: 'none' },
    { id: 'logos', type: 'select', label: 'Logos', options: ['one colour', 'as uploaded'], default: 'one colour' },
    { id: 'pause_control', type: 'select', label: 'Pause switch', options: ['show', 'hide'], default: 'show' },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
  ],
} as const;

type Item = { text?: string; link?: string; image?: ImageData | null };
type CollectionList = { items?: CollectionData[] } | CollectionData[] | null;
type Props = {
  t: Translate; site?: SiteInfo; source?: string; items?: Item[]; collections?: CollectionList; size?: string; type?: string; outline?: string;
  separator?: string; tone?: string; speed?: string; direction?: string; tilt?: string; logos?: string; pause_control?: string; background_colour?: string; text_colour?: string;
};

// The band's type at each size: the CSS size, its largest px (for the width estimate) and the space around a separator.
const SIZES: Record<string, { font: string; max: number; pad: string; gap: string }> = {
  ticker: { font: '13px', max: 13, pad: '9px', gap: '28px' },
  medium: { font: 'clamp(22px, 3.2vw, 40px)', max: 40, pad: 'clamp(10px, 1.4vw, 16px)', gap: 'clamp(18px, 2.4vw, 32px)' },
  large: { font: 'clamp(36px, 6.4vw, 92px)', max: 92, pad: 'clamp(12px, 1.6vw, 22px)', gap: 'clamp(22px, 3vw, 44px)' },
  huge: { font: 'clamp(56px, 12vw, 172px)', max: 172, pad: 'clamp(10px, 1.4vw, 20px)', gap: 'clamp(26px, 3.6vw, 56px)' },
};
const MARKS: Record<string, string> = { star: '✦', slash: '/', dot: '●', dash: '—', none: '' };
const SPEEDS: Record<string, number> = { slow: 45, medium: 80, fast: 130 }; // px a second
const COVER = 2400; // px each half must cover: a wide screen plus the tilt's overhang

// A store category list as its items (a collection_list field gives {items} or a list).
const listOf = (v: CollectionList): CollectionData[] => (Array.isArray(v) ? v : Array.isArray(v?.items) ? v!.items! : []).filter((c) => c && typeof c.name === 'string');

export const styles = `
& .mq-band { isolation: isolate; }
& .mq-window { overflow: hidden; }
& .mq-track { display: flex; width: max-content; }
& .mq-run { display: flex; flex: none; align-items: center; margin: 0; padding: 0; list-style: none; }
& .mq-run a { color: inherit; text-decoration: none; }
& .mq-run a:hover { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: .12em; }
& .mq-hollow { -webkit-text-stroke: var(--mq-line) currentColor; -webkit-text-fill-color: transparent; }
[dir="rtl"] & .mq-hollow { -webkit-text-stroke-width: calc(2 * var(--mq-line)); -webkit-text-fill-color: var(--mq-bg); paint-order: stroke; }
& .mq-pause { position: absolute; top: 50%; inset-inline-end: 8px; z-index: 1; display: grid; place-items: center; width: 30px; height: 30px; margin-top: -15px; background: var(--mq-bg); color: var(--mq-fg); box-shadow: 0 0 0 2px var(--mq-fg); cursor: pointer; }
& .mq-pause input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; }
& .mq-pause:has(input:focus-visible) { outline: 2px solid var(--mq-fg); outline-offset: 3px; }
& .mq-pause .mq-play { display: none; }
& .mq-pause:has(input:checked) .mq-play { display: block; }
& .mq-pause:has(input:checked) .mq-bars { display: none; }
@media (prefers-reduced-motion: no-preference) {
  & .mq-track { animation: mq-slide linear infinite; }
  & .mq-window:hover .mq-track, & .mq-window:focus-within .mq-track, & .mq-band:has(.mq-pause input:checked) .mq-track { animation-play-state: paused; }
}
@media (prefers-reduced-motion: reduce) {
  & .mq-pause { display: none; }
}
@keyframes mq-slide { to { transform: translateX(calc(-50% * var(--uk-dir, 1))); } }
`;

export default function Marquee({ t, site, source = 'text', items = [], collections, size = 'large', type = 'display', outline = 'alternate', separator = 'star', tone = 'black', speed = 'medium', direction = 'left', tilt = 'none', logos = 'one colour', pause_control = 'show', ...colours }: Props) {
  const words: { text: string; href?: string; logo?: ImageData }[] = (() => {
    if (source === 'categories') return listOf(collections ?? null).map((c) => ({ text: c.name, href: safeUrl(c.url) }));
    if (source === 'store name') return site?.store.name ? [{ text: site.store.name }, { text: site.store.name }] : [];
    const own = items.filter((i) => i && ((typeof i.text === 'string' && i.text.trim()) || i.image?.url)).map((i) => ({ text: (i.text ?? '').trim(), href: safeUrl(i.link), logo: i.image?.url ? i.image : undefined }));
    if (source === 'announcement') {
      const a = site?.brand.announcement;
      return a?.text ? [{ text: a.text, href: safeUrl(a.link_url ?? undefined) }, ...own] : own;
    }
    return own;
  })();
  if (!words.length) return null;
  const s = SIZES[size] ?? SIZES.large;
  const mono = type === 'mono' || size === 'ticker';
  const mark = MARKS[separator] ?? '';
  // a character's width at the largest size: condensed capitals about .52em, monospace .62em, plus the tracking
  const em = mono ? 0.62 + 0.08 : 0.52 + 0.02;
  const gapPx = size === 'ticker' ? 28 : s.max * 0.36;
  const runWidth = words.reduce((w, x) => w + (x.logo ? s.max * 3 : x.text.length * em * s.max) + (mark ? gapPx * 2 + s.max * 0.6 : gapPx), 0);
  const repeat = Math.max(1, Math.ceil(COVER / Math.max(runWidth, 1)));
  const seconds = Math.round(((runWidth * repeat) / (SPEEDS[speed] ?? SPEEDS.medium)) * 10) / 10;
  const palette: Record<string, { bg: string; fg: string; edge: string }> = {
    black: { bg: 'var(--uk-color-heading)', fg: 'var(--uk-color-bg)', edge: 'transparent' },
    acid: { bg: 'var(--uk-color-highlight)', fg: '#0b0b0b', edge: '#0b0b0b' },
    white: { bg: 'var(--uk-color-bg)', fg: 'var(--uk-color-heading)', edge: 'var(--uk-color-heading)' },
  };
  const own = sectionColours(colours);
  const p = palette[tone] ?? palette.black;
  const bg = own?.background ?? p.bg;
  const fg = own?.color ?? p.fg;
  const hollow = (i: number) => !mono && (outline === 'all' || (outline === 'alternate' && i % 2 === 1));
  const run = (copy: number) => (
    <ul key={copy} className="mq-run" aria-hidden={copy > 0 ? 'true' : undefined}>
      {words.map((w, i) => {
        const h = hollow(i);
        // a logo: as tall as the words, its own name its alt text; one color turns it the band's text color (black or white)
        const mark1 = w.logo ? (
          <img src={w.logo.url} alt={copy > 0 ? '' : w.text || w.logo.alt || ''} loading="lazy" style={{ display: 'block', width: 'auto', height: '0.86em', maxWidth: 'none', objectFit: 'contain', filter: logos === 'as uploaded' ? undefined : tone === 'black' ? 'brightness(0) invert(1)' : 'brightness(0)' }} />
        ) : null;
        const word = w.href
          ? <a href={w.href} tabIndex={copy > 0 ? -1 : undefined} className={h && !w.logo ? 'mq-hollow' : undefined}>{mark1 ?? w.text}</a>
          : <span className={h && !w.logo ? 'mq-hollow' : undefined}>{mark1 ?? w.text}</span>;
        return (
          <li key={i} style={{ display: 'flex', alignItems: 'center', gap: mark ? s.gap : 0, paddingInlineEnd: s.gap, whiteSpace: 'nowrap' }}>
            {word}
            {mark ? <span aria-hidden="true" style={{ fontSize: mark === '●' ? '.42em' : '.7em', lineHeight: 1, color: tone === 'black' && !own ? 'var(--uk-color-highlight)' : 'inherit' }}>{mark}</span> : null}
          </li>
        );
      })}
    </ul>
  );
  // copy 0 is the readable run; the rest repeat it to fill both halves of the track
  const copies = Array.from({ length: repeat * 2 }, (_, i) => run(i));
  const angle = tilt === 'up' ? -2 : tilt === 'down' ? 2 : 0;
  return (
    <section style={{ position: 'relative', padding: angle ? 'clamp(18px, 3vw, 44px) 0' : 0, overflow: angle ? 'hidden' : undefined }}>
      <div
        className="mq-band"
        style={{
          position: 'relative', '--mq-bg': bg, '--mq-fg': fg, '--mq-line': `max(1px, ${s.max > 60 ? '0.022em' : '0.03em'})`, background: bg, color: fg,
          borderTop: `2px solid ${p.edge}`, borderBottom: `2px solid ${p.edge}`,
          transform: angle ? `rotate(calc(${angle}deg * var(--uk-dir, 1)))` : undefined, width: angle ? '104%' : undefined, marginInlineStart: angle ? '-2%' : undefined,
          fontFamily: mono ? 'var(--uk-font-accent, var(--uk-font-body))' : 'var(--uk-font-heading)',
          fontSize: s.font, fontWeight: mono ? 400 : 700, lineHeight: 1.05, letterSpacing: mono ? '.08em' : '.02em', textTransform: 'uppercase',
        }}
      >
        <div className="mq-window" style={{ padding: `${s.pad} 0` }}>
          <div className="mq-track" style={{ animationDuration: `${seconds}s`, animationDirection: direction === 'right' ? 'reverse' : undefined }}>
            {copies}
          </div>
        </div>
        {pause_control !== 'hide' && t('marquee.pause') ? (
          <label className="mq-pause" style={{ width: size === 'ticker' ? 24 : undefined, height: size === 'ticker' ? 24 : undefined, marginTop: size === 'ticker' ? -12 : undefined, insetInlineEnd: size === 'ticker' ? 6 : undefined }}>
            <input type="checkbox" />
            <span className="uk-visually-hidden">{t('marquee.pause')}</span>
            <svg className="mq-bars" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" /></svg>
            <svg className="mq-play" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 2l7 4-7 4z" fill="currentColor" /></svg>
          </label>
        ) : null}
      </div>
    </section>
  );
}
