import type { SiteInfo, Translate } from 'ui-kit';
import { safeUrl, sectionColours } from 'ui-kit';

// The thin band over the header: the store-wide announcement (the theme settings' one, when set) and the merchant's own
// messages, in small capitals, scrolling slowly where the shopper hasn't asked for reduced motion (still otherwise, and
// stopped while pointed at, while a link in it has focus, or by its pause switch: a plain checkbox, no script). The
// messages repeat until each half of the track is wider than a wide screen, so the loop has no seam; the first run is
// what screen readers and keyboards get. Big dividing bands between sections are the Marquee section.
export const schema = {
  label: 'Ticker',
  fields: [
    {
      id: 'items', type: 'list', label: 'Messages', help: 'Shown after the store-wide announcement.', max: 8,
      item: [
        { id: 'text', type: 'text', label: 'Text' },
        { id: 'link', type: 'url', label: 'Link' },
      ],
      default: [],
    },
    { id: 'motion', type: 'select', label: 'Movement', options: ['scroll', 'still'], default: 'scroll' },
    { id: 'tone', type: 'select', label: 'Colors', options: ['acid', 'black', 'white'], default: 'acid' },
    { id: 'pause_control', type: 'select', label: 'Pause switch', options: ['show', 'hide'], default: 'show' },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
  ],
} as const;

type Props = {
  t: Translate; site?: SiteInfo; items?: { text?: string; link?: string }[]; motion?: string; tone?: string; pause_control?: string;
  background_colour?: string; text_colour?: string;
};

const BG: Record<string, string> = { acid: 'var(--uk-color-highlight)', black: 'var(--uk-color-heading)', white: 'var(--uk-color-bg)' };
const FG: Record<string, string> = { acid: '#0b0b0b', black: 'var(--uk-color-bg)', white: 'var(--uk-color-heading)' };

export const styles = `
& .tk-band { isolation: isolate; }
& .tk-window { overflow: hidden; }
& .tk-track { display: flex; width: max-content; }
& .tk-run { display: flex; flex: none; align-items: center; margin: 0; padding: 0; list-style: none; }
& .tk-run a { color: inherit; text-underline-offset: 3px; }
& .tk-pause { position: absolute; top: 50%; inset-inline-end: 6px; display: grid; place-items: center; width: 24px; height: 24px; margin-top: -12px; background: var(--tk-bg); color: inherit; box-shadow: 0 0 0 2px currentColor; cursor: pointer; }
& .tk-pause input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; }
& .tk-pause:has(input:focus-visible) { outline: 2px solid currentColor; outline-offset: 2px; }
& .tk-pause .tk-play { display: none; }
& .tk-pause:has(input:checked) .tk-play { display: block; }
& .tk-pause:has(input:checked) .tk-bars { display: none; }
& .tk-still .tk-track { width: auto; justify-content: center; }
& .tk-still .tk-run { flex: 0 1 auto; flex-wrap: wrap; justify-content: center; row-gap: 6px; padding: 0 var(--uk-gutter); }
@media (prefers-reduced-motion: no-preference) {
  & .tk-moving .tk-track { animation: tk-slide linear infinite; }
  & .tk-window:hover .tk-track, & .tk-window:focus-within .tk-track, & .tk-band:has(.tk-pause input:checked) .tk-track { animation-play-state: paused; }
}
@media (prefers-reduced-motion: reduce) {
  & .tk-pause { display: none; }
}
@keyframes tk-slide { to { transform: translateX(calc(-50% * var(--uk-dir, 1))); } }
`;

export default function Ticker({ t, site, items = [], motion = 'scroll', tone = 'acid', pause_control = 'show', ...colours }: Props) {
  const a = site?.brand.announcement;
  const words = [
    ...(a?.text ? [{ text: a.text, href: safeUrl(a.link_url ?? undefined) }] : []),
    ...items.filter((i) => i && typeof i.text === 'string' && i.text.trim()).map((i) => ({ text: i.text!.trim(), href: safeUrl(i.link) })),
  ];
  if (!words.length) return null;
  const moving = motion !== 'still';
  // 13 px capitals in a monospace with tracking: about 9 px a character, and 56 px between messages
  const runWidth = words.reduce((w, x) => w + x.text.length * 9.2 + 56, 0);
  const repeat = moving ? Math.max(1, Math.ceil(2400 / runWidth)) : 0;
  const seconds = Math.round((runWidth * Math.max(repeat, 1)) / 40);
  const toneKey = BG[tone] ? tone : 'acid';
  const run = (copy: number) => (
    <ul key={copy} className="tk-run" aria-hidden={copy > 0 ? 'true' : undefined}>
      {words.map((w, i) => (
        <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 28, paddingInlineEnd: 28, whiteSpace: moving ? 'nowrap' : undefined }}>
          {w.href ? <a href={w.href} tabIndex={copy > 0 ? -1 : undefined}>{w.text}</a> : <span>{w.text}</span>}
          <span aria-hidden="true" style={{ fontSize: 9 }}>✦</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div
      className={moving ? 'tk-band tk-moving' : 'tk-band tk-still'}
      style={{
        position: 'relative', background: BG[toneKey], color: FG[toneKey], '--tk-bg': BG[toneKey], borderBottom: toneKey === 'white' ? '2px solid var(--uk-color-heading)' : undefined,
        fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, fontWeight: 700, lineHeight: 1.2, letterSpacing: '.12em', textTransform: 'uppercase',
        ...sectionColours(colours, 'page'),
      }}
    >
      <div className="tk-window" style={{ padding: '10px 0' }}>
        <div className="tk-track" style={{ animationDuration: `${seconds}s` }}>
          {moving ? Array.from({ length: repeat * 2 }, (_, i) => run(i)) : run(0)}
        </div>
      </div>
      {moving && pause_control !== 'hide' && t('marquee.pause') ? (
        <label className="tk-pause">
          <input type="checkbox" />
          <span className="uk-visually-hidden">{t('marquee.pause')}</span>
          <svg className="tk-bars" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" /></svg>
          <svg className="tk-play" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 2l7 4-7 4z" fill="currentColor" /></svg>
        </label>
      ) : null}
    </div>
  );
}
