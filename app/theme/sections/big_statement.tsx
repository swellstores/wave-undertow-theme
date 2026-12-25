import type { Translate } from 'ui-kit';
import { safeUrl, sectionColours } from 'ui-kit';

// One line of brand voice set as large as the page allows. Words between asterisks (*like this*) are marked: on an acid
// block, outlined, or underlined in acid, as the merchant picks. With a link, a button under it.
// The acid block is about as tall as the line, not as the letters' own box, which in a tall face (Oswald) is half as
// high again and would cover the line above.
// Outlined words read from the right are filled with the band's color (--bs-paper): Arabic letters overlap where they
// join, and the lines inside would show. Their acid block is taller, and the lines stand further apart.
export const schema = {
  label: 'Big statement',
  fields: [
    { id: 'eyebrow', type: 'text', label: 'Eyebrow' },
    { id: 'text', type: 'textarea', label: 'Statement', help: 'Words between asterisks are marked.', default: 'Shop the *latest* arrivals.' },
    { id: 'mark', type: 'select', label: 'Marked words', options: ['acid block', 'outline', 'underline'], default: 'acid block' },
    { id: 'size', type: 'select', label: 'Size', options: ['huge', 'large', 'medium'], default: 'huge' },
    { id: 'align', type: 'select', label: 'Alignment', options: ['left', 'center'], default: 'left' },
    { id: 'link_label', type: 'text', label: 'Link label' },
    { id: 'link_href', type: 'url', label: 'Link' },
    { id: 'tone', type: 'select', label: 'Background', options: ['page', 'black', 'acid'], default: 'page' },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
  ],
} as const;

type Props = {
  t: Translate; eyebrow?: string; text?: string; mark?: string; size?: string; align?: string; link_label?: string; link_href?: string; tone?: string;
  background_colour?: string; text_colour?: string;
};

const SIZES: Record<string, string> = { huge: 'clamp(48px, 9vw, 160px)', large: 'clamp(40px, 6.4vw, 108px)', medium: 'clamp(30px, 4.2vw, 64px)' };

// A heading's size, never wider than the page: the size asked for, or less when its longest word would not fit the
// container (about .62em a capital in the display face, generously). Never under 30px: a longer word breaks instead.
const fit = (text: string, size: string) => {
  const longest = Math.max(4, ...String(text).split(/\s+/).map((w) => w.length));
  return `max(30px, min(${size}, calc((100vw - 2 * var(--uk-gutter)) / ${(longest * 0.62).toFixed(2)})))`;
};

export const styles = `
& .bs-acid { padding: 0 .12em; background: linear-gradient(var(--uk-color-highlight), var(--uk-color-highlight)) 50% calc(50% + var(--bs-drop, .05em)) / 100% var(--bs-block, 1em) no-repeat; color: var(--bs-on-acid); box-decoration-break: clone; -webkit-box-decoration-break: clone; }
[dir="rtl"] &:has(.bs-acid) { --bs-lead: 1.2; --bs-block: 1.2em; --bs-drop: 0em; }
& .bs-outline { -webkit-text-fill-color: transparent; -webkit-text-stroke: max(1.5px, .025em) currentColor; }
[dir="rtl"] & .bs-outline { -webkit-text-stroke-width: max(3px, .05em); -webkit-text-fill-color: var(--bs-paper); paint-order: stroke; }
& .bs-underline { text-decoration: underline; text-decoration-color: var(--uk-color-highlight); text-decoration-thickness: .12em; text-underline-offset: .1em; }
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    & .bs-acid { background-position: calc(50% - 50% * var(--uk-dir, 1)) calc(50% + var(--bs-drop, .05em)); animation: bs-fill linear both; animation-timeline: view(); animation-range: entry 20% cover 45%; }
  }
}
@keyframes bs-fill { from { background-size: 0 var(--bs-block, 1em); color: inherit; } to { background-size: 100% var(--bs-block, 1em); color: var(--bs-on-acid); } }
`;

export default function BigStatement({ t, eyebrow, text = '', mark = 'acid block', size = 'huge', align = 'left', link_label, link_href, tone = 'page', ...colours }: Props) {
  const words = String(text ?? '').trim();
  if (!words) return null;
  const own = sectionColours(colours);
  const black = tone === 'black' && !own;
  const acid = tone === 'acid' && !own;
  // *marked* runs alternate with plain ones: even parts plain, odd parts marked
  const parts = words.split('*');
  const cls = mark === 'outline' ? 'bs-outline' : mark === 'underline' ? 'bs-underline' : acid ? 'bs-outline' : 'bs-acid';
  const to = { link: link_label ? safeUrl(link_href) : undefined };
  const sizeKey = size || 'huge';
  return (
    <section
      style={{
        padding: 'var(--uk-section-md) 0', background: black ? 'var(--uk-color-heading)' : acid ? 'var(--uk-color-highlight)' : undefined,
        color: black ? 'var(--uk-color-bg)' : acid ? '#0b0b0b' : 'var(--uk-color-heading)', '--bs-on-acid': '#0b0b0b', '--bs-paper': own?.background ?? (black ? 'var(--uk-color-heading)' : acid ? 'var(--uk-color-highlight)' : 'var(--uk-color-bg)'), ...sectionColours(colours),
      }}
    >
      <div className="uk-container uk-container--wide" style={{ textAlign: align === 'center' ? 'center' : 'start' }}>
        {eyebrow ? <p className="uk-eyebrow" style={{ margin: '0 0 var(--uk-space-5)', color: 'inherit' }}>{eyebrow}</p> : null}
        <p className="uk-title" style={{ maxWidth: align === 'center' ? undefined : '16ch', margin: align === 'center' ? '0 auto' : 0, fontFamily: 'var(--uk-font-heading)', fontSize: fit(words.replace(/\*/g, ''), SIZES[sizeKey] ?? SIZES.huge), fontWeight: 700, lineHeight: 'var(--bs-lead, 0.92)', letterSpacing: '-.005em', textTransform: 'uppercase', textWrap: 'balance', overflowWrap: 'anywhere' }}>
          {parts.map((part, i) => (i % 2 === 1 && part ? <span key={i} className={cls}>{part}</span> : part))}
        </p>
        {to.link ? <p style={{ margin: 'var(--uk-space-6) 0 0' }}><a className="uk-button uk-button--primary" href={to.link}>{link_label}</a></p> : null}
      </div>
    </section>
  );
}
