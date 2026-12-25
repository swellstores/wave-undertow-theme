import { useId } from 'react';
import type { ImageData, ProductData, ProductList, ProductOption, SiteInfo, Translate } from 'ui-kit';
import { CardRating, FilterForm, Image, Icon, Pagination, Price, QuickAdd, quickAddable, safeUrl, SearchBox, sectionColours, SortSelect, SwatchDot } from 'ui-kit';

// A wall of product cards for any list of the store's products: a grid, or a rail that swipes sideways. Each card is
// Swell's data only: its photo (the second photo on hover and keyboard focus), its name and price, its rating (a
// reviews app's: stars and the count, nothing without one), a sale badge from
// Swell's two prices, "Sold out" stamped across the photo when nothing can be bought, badges from the merchant's own
// product tags (new, limited, restock…), its color swatches, the sizes it is made in, and quick add (a product with
// nothing to choose adds in one click; any other links to its page). A product whose drop date (a product attribute the
// merchant names) is still ahead says "Coming soon" with the date, and has no add button.
// The page's own list (a category's, all products' or a search's) also gets its bar: the count, the sort and a Filter
// disclosure (open while filters are chosen, so their removal links show), then its page links; on the search page, the
// search box and the result count. Everything is a link or a plain form, so it all works without scripts.
// What a card shows (hover, sizes, swatches, badges, quick add) and the drop date's attribute and time zone are the
// theme's own settings (site.theme_settings), the same on every wall.
export const schema = {
  label: 'Product wall',
  fields: [
    { id: 'eyebrow', type: 'text', label: 'Eyebrow' },
    { id: 'heading', type: 'text', label: 'Heading', default: 'Just dropped' },
    { id: 'link_label', type: 'text', label: 'Link label', default: 'View all' },
    { id: 'link_href', type: 'url', label: 'Link', default: '/products' },
    { id: 'products', type: 'product_list', label: 'Store products', max: 48, filters: true, default: { from: 'all', sort: 'newest', limit: 8 } },
    { id: 'layout', type: 'select', label: 'Layout', options: ['grid', 'rail'], default: 'grid' },
    { id: 'columns', type: 'select', label: 'Columns', help: 'For desktop.', options: ['4', '3', '5', '2'], default: '4' },
    { id: 'phone_columns', type: 'select', label: 'Columns on phone', help: 'For phones.', options: ['2', '1'], default: '2' },
    { id: 'stagger', type: 'select', label: 'Stagger the columns', help: 'For desktop.', options: ['none', 'offset'], default: 'none' },
    { id: 'photo', type: 'select', label: 'Photo shape', options: ['portrait', 'square', 'tall'], default: 'portrait' },
    { id: 'time_zone', type: 'text', label: 'Drop dates\' time zone (now a theme setting)', retired: true },
    { id: 'filters', type: 'select', label: 'Filters', help: 'For the page\'s own product list.', options: ['show', 'hide'], default: 'show' },
    { id: 'show_sort', type: 'select', label: 'Sort', help: 'For the page\'s own product list.', options: ['show', 'hide'], default: 'show' },
    { id: 'show_count', type: 'select', label: 'Product count', help: 'For the page\'s own product list.', options: ['show', 'hide'], default: 'show' },
    { id: 'search_box', type: 'select', label: 'Search box', help: 'For the search page.', options: ['hide', 'show'], default: 'hide' },
    { id: 'promo_image', type: 'image', label: 'Feature tile: photo' },
    { id: 'promo_heading', type: 'text', label: 'Feature tile: heading', help: 'Leave empty for no feature tile.' },
    { id: 'promo_text', type: 'text', label: 'Feature tile: text' },
    { id: 'promo_link_label', type: 'text', label: 'Feature tile: link label' },
    { id: 'promo_href', type: 'url', label: 'Feature tile: link' },
    { id: 'promo_position', type: 'select', label: 'Feature tile: place', options: ['first', 'after 3', 'after 6'], default: 'first' },
    { id: 'tone', type: 'select', label: 'Background', options: ['page', 'muted', 'black'], default: 'page' },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
    { id: 'accent_colour', type: 'color', label: 'Accent color' },
  ],
} as const;

type Props = {
  t: Translate; site?: SiteInfo; eyebrow?: string; heading?: string; link_label?: string; link_href?: string; products?: ProductList | null;
  layout?: string; columns?: string; phone_columns?: string; stagger?: string; photo?: string; filters?: string; show_sort?: string; show_count?: string;
  search_box?: string; tone?: string; background_colour?: string; text_colour?: string; accent_colour?: string;
  promo_image?: ImageData | null; promo_heading?: string; promo_text?: string; promo_link_label?: string; promo_href?: string; promo_position?: string;
};

// ---- drop dates (the same rules as the drop section) ----
// A drop time as written in an attribute or a setting: an ISO time with its offset ("2026-11-21T18:00:00-05:00", or Z),
// else a wall-clock time "2026-11-21 18:00" (or "…T18:00") in the time zone given (IANA, e.g. Europe/London; UTC when
// it is unknown). null when it can't be read.
const WALL_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/;
function dropTime(value: unknown, zone: string): number | null {
  const v = typeof value === 'string' ? value.trim() : '';
  if (!v) return null;
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(v) && /T/.test(v)) {
    const at = Date.parse(v);
    return Number.isFinite(at) ? at : null;
  }
  const m = WALL_RE.exec(v);
  if (!m) return null;
  const [y, mo, d, h, mi] = [m[1], m[2], m[3], m[4] ?? '0', m[5] ?? '0'].map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  if (!Number.isFinite(wall)) return null;
  let guess = wall;
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: zone || 'UTC', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    for (let i = 0; i < 2; i++) {
      const parts = Object.fromEntries(f.formatToParts(guess).map((x) => [x.type, x.value]));
      const seen = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour) % 24, Number(parts.minute));
      guess = wall - (seen - guess);
    }
  } catch {
    return wall;
  }
  return guess;
}
// The date in the page's language, short ("Nov 21"), in the drop's time zone.
function shortDate(at: number, locale: string | undefined, zone: string): string {
  const fmt = (tag: string, z: string) => new Intl.DateTimeFormat(tag, { month: 'short', day: 'numeric', timeZone: z }).format(at);
  try {
    return fmt(locale || 'en-US', zone || 'UTC');
  } catch {
    return fmt('en-US', 'UTC');
  }
}

// The product's size option: the one with the merchant's name for it, else a variant option named like a size.
const SIZE_RE = /^(size|sizes|größe|grosse|taille|talla|tamanho|taglia|maat|storlek)$/i;
function sizeOption(p: ProductData, name: string): ProductOption | null {
  const opts = (p.options ?? []).filter((o) => o && o.input !== 'text' && Array.isArray(o.choices) && o.choices.length);
  const wanted = name.trim().toLowerCase();
  return opts.find((o) => o.name.trim().toLowerCase() === wanted) ?? opts.find((o) => SIZE_RE.test(o.name.trim())) ?? null;
}

const PHOTO: Record<string, string> = { portrait: '4 / 5', square: '1 / 1', tall: '2 / 3' };

export const styles = `
& .hg-grid { display: grid; grid-template-columns: repeat(var(--hg-cols), minmax(0, 1fr)); gap: clamp(28px, 3vw, 44px) clamp(12px, 1.4vw, 20px); margin: 0; padding: 0; list-style: none; }
& .hg-rail { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - (var(--hg-cols) - 1) * 16px) / var(--hg-cols) - 2%); gap: 16px; margin: 0; padding: 0 0 18px; list-style: none; overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: thin; scrollbar-color: var(--uk-color-ink) transparent; }
& .hg-rail > li { scroll-snap-align: start; }
& .hg-grid > .hg-promo { grid-column: span 2; }
& .hg-dense { grid-auto-flow: row dense; }
& .hg-promo-tile { position: relative; display: grid; align-content: end; height: 100%; min-height: clamp(260px, 24vw, 420px); overflow: hidden; padding: clamp(16px, 2vw, 28px); background: var(--uk-color-heading); color: var(--uk-color-bg); text-decoration: none; isolation: isolate; }
& .hg-promo-tile--photo { background: var(--hg-on-acid); color: var(--hg-on-photo); }
& .hg-promo-tile .uk-media { position: absolute; inset: 0; z-index: -1; border-radius: 0; }
& .hg-promo-tile .uk-media::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, color-mix(in srgb, var(--hg-shade) 70%, transparent), transparent 70%); }
& .hg-promo-tile:focus-visible { outline: 3px solid var(--uk-color-highlight); outline-offset: -3px; }
& .hg-card { position: relative; isolation: isolate; display: grid; grid-template-rows: auto 1fr; gap: 12px; height: 100%; }
& .hg-info { display: flex; flex-direction: column; gap: 6px; }
& .hg-info > .hg-buy { margin-top: auto; padding-top: 4px; }
& .hg-info > .uk-card-rating { margin: 0; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 11px; line-height: inherit; letter-spacing: .06em; }
& .hg-info > .uk-card-rating .uk-stars { color: var(--uk-color-ink); }
& .hg-info > .uk-card-rating .uk-stars svg { width: 12px; height: 12px; }
& .hg-media { position: relative; display: block; overflow: hidden; background: var(--uk-color-tile); }
& .hg-media > img, & .hg-alt > img { width: 100%; height: 100%; object-fit: cover; }
& .hg-alt { position: absolute; inset: 0; opacity: 0; }
& .hg-card:hover .hg-alt, & .hg-card:focus-within .hg-alt { opacity: 1; }
& .hg-name a { color: inherit; text-decoration: none; }
& .hg-name a::after { content: ""; position: absolute; inset: 0; z-index: 1; }
& .hg-name a:focus-visible { outline: none; }
& .hg-card:has(.hg-name a:focus-visible) { outline: 2px solid var(--uk-color-ink); outline-offset: 4px; }
& .hg-buy { position: relative; z-index: 2; }
& .hg-size + .hg-size::before { content: "·"; margin: 0 .4em; opacity: .5; }
& .hg-filter { position: static; }
& .hg-filter > summary { list-style: none; cursor: pointer; }
& .hg-filter > summary::-webkit-details-marker { display: none; }
& .hg-filter[open] > summary { background: var(--uk-color-highlight); color: var(--hg-on-acid); box-shadow: 0 0 0 6px var(--uk-color-highlight); }
& .hg-filter[open] > summary .uk-icon:last-child { transform: rotate(180deg); }
& .hg-filter-panel { position: absolute; left: 0; right: 0; top: calc(100% + 2px); z-index: 30; max-height: min(70vh, 640px); overflow-y: auto; padding: clamp(16px, 2vw, 28px); background: var(--uk-color-bg); box-shadow: 0 2px 0 0 var(--uk-color-heading), 0 24px 48px -24px color-mix(in srgb, var(--uk-color-heading) 40%, transparent); }
& .hg-filter-panel .uk-filters-form { grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); align-items: start; gap: 24px 32px; }
& .hg-filter-panel .uk-filters-form > .uk-button { grid-column: 1 / -1; justify-self: start; }
& .hg-filter-panel .uk-active-filters { display: none; }
& .hg-filter-panel legend { font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12px; letter-spacing: .14em; text-transform: uppercase; }
& .hg-chips a { display: inline-flex; align-items: center; gap: 8px; min-height: 34px; padding: 0 12px; background: var(--uk-color-heading); color: var(--uk-color-bg); text-decoration: none; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
& .hg-chips a:hover { background: var(--uk-color-highlight); color: var(--hg-on-acid); }
& .hg-bar .uk-inline-form .uk-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
& .hg-bar .uk-inline-form .uk-input { min-height: 44px; }
& .hg-bar .uk-inline-form .uk-button { min-height: 44px; padding: 0 16px; }
@media (hover: hover) {
  & .hg-quick { opacity: 0; transform: translateY(6px); }
  & .hg-card:hover .hg-quick, & .hg-card:focus-within .hg-quick { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: no-preference) {
  & .hg-alt { transition: opacity .25s ease; }
  & .hg-zoom .hg-media > img { transition: transform .6s cubic-bezier(.2,.7,.2,1); }
  & .hg-zoom:hover .hg-media > img { transform: scale(1.05); }
  & .hg-quick { transition: opacity .18s ease, transform .18s ease; }
}
@media (min-width: 990px) {
  & .hg-stagger > li:nth-child(even) { transform: translateY(var(--hg-offset)); }
  & .hg-stagger { padding-bottom: var(--hg-offset); }
}
@media (prefers-reduced-motion: no-preference) {
  & .hg-promo-tile .uk-media > img { transition: transform .8s cubic-bezier(.2,.7,.2,1); }
  & .hg-promo-tile:hover .uk-media > img { transform: scale(1.04); }
}
@media (max-width: 989px) {
  & .hg-grid { grid-template-columns: repeat(var(--hg-cols-md), minmax(0, 1fr)); }
  & .hg-rail { grid-auto-columns: calc((100% - 16px) / 2.3); }
}
@media (max-width: 600px) {
  & .hg-grid { grid-template-columns: repeat(var(--hg-cols-sm), minmax(0, 1fr)); column-gap: 10px; }
  & .hg-grid > .hg-promo { grid-column: 1 / -1; }
  & .hg-rail { grid-auto-columns: 72%; }
}
@media (hover:none){& .hg-alt{display:none}}
`;

type Look = {
  t: Translate; site?: SiteInfo; ratio: string; hover: string; sizes: string; sizeName: string; swatches: boolean; tags: string[]; sale: string; quick: boolean;
  dropAttr: string; zone: string; level: 2 | 3; now: number; img: string;
};

// Badge colors read the section's own ink and paper (--hg-ink, --hg-paper: set on the section before a black band
// turns the tokens round inside it), so they read on any background; the sale label is the page's background color
// (light on the light palette's red, dark on the dark palette's), as ui-kit's white fails on a light sale red.
const BADGE_BG: Record<string, string> = { sold: 'var(--hg-ink)', sale: 'var(--uk-color-sale)', tag: 'var(--uk-color-highlight)', soon: 'var(--hg-ink)' };
const BADGE_FG: Record<string, string> = { sold: 'var(--hg-paper)', sale: 'var(--hg-on-sale)', tag: '#0b0b0b', soon: 'var(--hg-paper)' };
function Badge({ children, tone }: { children: string; tone: 'sold' | 'sale' | 'tag' | 'soon' }) {
  return (
    <span style={{ display: 'inline-block', padding: '5px 8px 4px', fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 11, fontWeight: 700, lineHeight: 1.1, letterSpacing: '.1em', textTransform: 'uppercase', background: BADGE_BG[tone], color: BADGE_FG[tone] }}>
      <bdi>{children}</bdi>
    </span>
  );
}

// The card's name, an h3 under a section heading (else an h2), its link stretched over the whole card.
function CardName({ p, level }: { p: ProductData; level: 2 | 3 }) {
  const link = <a href={p.url}>{p.name}</a>;
  const look = { margin: 0, fontFamily: 'var(--uk-font-heading)', fontSize: 'clamp(15px, 1.25vw, 18px)', fontWeight: 600, lineHeight: 1.15, letterSpacing: '.02em', textTransform: 'uppercase', color: 'var(--uk-color-heading)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as const;
  return level === 3
    ? <h3 className="hg-name" style={{ margin: look.margin, fontFamily: look.fontFamily, fontSize: look.fontSize, fontWeight: look.fontWeight, lineHeight: look.lineHeight, letterSpacing: look.letterSpacing, textTransform: look.textTransform, color: look.color, display: look.display, WebkitLineClamp: look.WebkitLineClamp, WebkitBoxOrient: look.WebkitBoxOrient, overflow: look.overflow }}>{link}</h3>
    : <h2 className="hg-name" style={{ margin: look.margin, fontFamily: look.fontFamily, fontSize: look.fontSize, fontWeight: look.fontWeight, lineHeight: look.lineHeight, letterSpacing: look.letterSpacing, textTransform: look.textTransform, color: look.color, display: look.display, WebkitLineClamp: look.WebkitLineClamp, WebkitBoxOrient: look.WebkitBoxOrient, overflow: look.overflow }}>{link}</h2>;
}

function Card({ p, look, priority }: { p: ProductData; look: Look; priority: boolean }) {
  const { t } = look;
  const sold = !!p.price && !p.available;
  const attr = look.dropAttr ? (p.attributes ?? []).find((a) => a && a.name.trim().toLowerCase() === look.dropAttr.trim().toLowerCase()) : undefined;
  const dropAt = attr ? dropTime(attr.values[0], look.zone) : null;
  const tagged = (p.tags ?? []).map((x) => x.toLowerCase());
  const soon = (dropAt !== null && dropAt > look.now) || tagged.includes('coming-soon') || tagged.includes('coming soon');
  const off = p.compare_at && p.price && p.compare_at.amount > 0 ? Math.round((1 - p.price.amount / p.compare_at.amount) * 100) : 0;
  const saleText = sold || soon || look.sale === 'none' || !p.compare_at ? '' : look.sale === 'percent' && off >= 1 && t('cards.sale_percent') ? t('cards.sale_percent', { percent: off }) : t('product.sale');
  const tag = look.tags.find((x) => tagged.includes(x));
  const second = look.hover === 'second photo' && p.image ? (p.images ?? []).find((i) => i && i.url && i.url !== p.image!.url) : undefined;
  const size = look.sizes === 'hide' ? null : sizeOption(p, look.sizeName);
  const values = size ? size.choices.map((c) => c.name).filter(Boolean) : [];
  const swatchOpt = look.swatches ? (p.options ?? []).find((o) => o && o !== size && (o.choices ?? []).some((c) => c.swatch)) : undefined;
  const swatched = swatchOpt ? swatchOpt.choices.filter((c) => c.swatch) : [];
  const onlySize = !!size && (p.options ?? []).filter((o) => o.variant || o.required).every((o) => o === size);
  return (
    <article className={look.hover === 'zoom' ? 'hg-card hg-zoom' : 'hg-card'}>
      <span className="hg-media" style={{ aspectRatio: look.ratio }}>
        {p.image ? (
          <Image image={p.image} alt="" sizes={look.img} priority={priority} />
        ) : (
          <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'var(--uk-color-text-subtle)' }}><Icon name="bag" size={40} /></span>
        )}
        {second ? <span className="hg-alt"><Image image={second} alt="" sizes={look.img} /></span> : null}
        {sold && t('product.sold_out') ? (
          <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'color-mix(in srgb, var(--uk-color-bg) 45%, transparent)' }}>
            <span style={{ padding: '6px 14px 4px', border: '3px solid var(--uk-color-heading)', background: 'var(--uk-color-bg)', color: 'var(--uk-color-heading)', fontFamily: 'var(--uk-font-heading)', fontSize: 'clamp(18px, 2vw, 26px)', fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', transform: 'rotate(calc(-8deg * var(--uk-dir, 1)))' }}>{t('product.sold_out')}</span>
          </span>
        ) : null}
        <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: 'calc(100% - 20px)' }}>
          {soon && t('drop.coming_soon') ? <Badge tone="soon">{t('drop.coming_soon')}</Badge> : null}
          {saleText ? <Badge tone="sale">{saleText}</Badge> : null}
          {tag && !sold ? <Badge tone="tag">{tag}</Badge> : null}
        </span>
      </span>
      <div className="hg-info">
        <CardName p={p} level={look.level} />
        <p style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px', margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13, color: 'var(--uk-color-ink)' }}>
          <Price price={p.price} compare={p.compare_at} labels={{ was: t('product.was'), now: t('product.now') }} />
          {sold && t('product.sold_out') ? <span className="uk-visually-hidden">{t('product.sold_out')}</span> : null}
          {soon && dropAt !== null && t('drop.on') ? <span style={{ color: 'var(--uk-color-text-muted)' }}>{t('drop.on', { date: shortDate(dropAt, look.site?.locale, look.zone) })}</span> : null}
        </p>
        <CardRating rating={p.rating} label={(average, count) => t('product.rated', { average, count })} />
        {values.length && t('cards.sizes') ? (
          <p className="hg-sizes" style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--uk-color-text-muted)' }}>
            <span className="uk-visually-hidden">{`${t('cards.sizes')}: `}</span>
            {look.sizes === 'range' && values.length > 2 ? (
              <span>{`${values[0]}–${values.at(-1)}`}</span>
            ) : size!.choices.map((c, i) => (
              <span key={i} className="hg-size" style={{ textDecoration: c.available === false ? 'line-through' : undefined, opacity: c.available === false ? 0.5 : undefined }}>{c.name}</span>
            ))}
          </p>
        ) : null}
        {swatched.length ? (
          <p style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, margin: '2px 0 0', fontSize: 11, color: 'var(--uk-color-text-muted)' }}>
            {swatched.slice(0, 6).map((c) => <SwatchDot key={c.id || c.name} swatch={c.swatch} />)}
            {swatched.length > 6 ? <bdi aria-hidden="true">{`+${swatched.length - 6}`}</bdi> : null}
            <span className="uk-visually-hidden">{`${swatchOpt!.name}: ${swatched.map((c) => c.name).join(', ')}`}</span>
          </p>
        ) : null}
        {look.quick && !soon ? (
          <div className="hg-buy hg-quick">
            {quickAddable(p) ? (
              <QuickAdd product={p} labels={{ add: t('product.quick_add'), choose: t('product.choose') }} full variant="primary" />
            ) : p.available ? (
              <a className="uk-button uk-button--secondary uk-button--full uk-sell-add" href={p.url}>
                {onlySize && t('cards.choose_size') ? t('cards.choose_size') : t('product.choose')}
                <span className="uk-visually-hidden">{`, ${p.name}`}</span>
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default function HoverGrid(p: Props) {
  const { t, site } = p;
  const anchor = useId();
  const list = p.products && typeof p.products === 'object' ? p.products : null;
  const items = Array.isArray(list?.items) ? list!.items.filter((x) => x && typeof x.id === 'string') : [];
  const main = !!list && Array.isArray(list.sort_options) && list.sort_options.length > 0;
  const searching = site?.page.kind === 'search';
  const chosen = main && Array.isArray(list!.active_filters) ? list!.active_filters.length : 0;
  const rail = p.layout === 'rail' && !main;
  if (!items.length && !main && !searching) return null;
  const cols = Math.min(5, Math.max(2, Number(p.columns) || 4));
  const photoKey = p.photo || 'portrait';
  // the theme's settings as the platform resolves them (every one, defaults filled in); a value of the wrong kind (or
  // site data without theme settings) is the schema's default
  const ts = site?.theme_settings ?? {};
  const word = (id: string, fallback: string) => (typeof ts[id] === 'string' ? ts[id] as string : fallback);
  const look: Look = {
    t, site, ratio: PHOTO[photoKey] ?? PHOTO.portrait, hover: ts.card_hover === 'zoom' || ts.card_hover === 'none' ? ts.card_hover : 'second photo',
    sizes: ts.card_sizes === 'all' ? 'all' : ts.card_sizes === 'none' ? 'hide' : 'range', sizeName: word('size_option', 'Size'), swatches: ts.card_swatches !== false,
    tags: word('card_badge_tags', 'new, limited, restock, exclusive').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 12),
    sale: ts.sale_badge === 'word' || ts.sale_badge === 'none' ? ts.sale_badge : 'percent', quick: ts.card_quick_add !== false,
    dropAttr: word('drop_attribute', 'Drop date'), zone: word('drop_time_zone', 'UTC').trim() || 'UTC', level: p.heading ? 3 : 2, now: Date.now(),
    // a card photo's width: 72% of the page (a rail) or half of it less the gap on a phone
    img: rail ? '(max-width: 600px) calc(72vw - 35px), (max-width: 990px) 43vw, 25vw' : '(max-width: 600px) calc(50vw - 29px), (max-width: 990px) 33vw, 25vw',
  };
  const own = sectionColours(p);
  const black = p.tone === 'black' && !own; // the section's own colors win over its tone
  const muted = p.tone === 'muted' && !own;
  const filters = main && p.filters !== 'hide' && (list!.filters.length > 0 || chosen > 0);
  // the chosen filters as links that remove them, shown on the bar (the panel opens over the products only when asked)
  const chips = main ? (list!.active_filters ?? []).map((a) => ({ label: a.label, href: safeUrl(a.remove_url)?.replace(/#.*$/, '') })).filter((c) => c.href && c.href.startsWith('/')).map((c) => ({ label: c.label, href: `${c.href}#${anchor}` })) : [];
  const head = p.eyebrow || p.heading || (p.link_label && p.link_href);
  const to = { all: p.link_label ? safeUrl(p.link_href) : undefined };
  const searchLabels = { field: t('search.field'), button: t('search.search') };
  const sortLabels = {
    label: t('sort.label'), apply: t('common.apply'), featured: t('sort.featured'), best_selling: t('sort.best_selling'), newest: t('sort.newest'),
    price_asc: t('sort.price_low'), price_desc: t('sort.price_high'), name: t('sort.name'),
  };
  const countText = main && p.show_count !== 'hide' ? (searching && list!.query ? t('search.results', { count: list!.total, query: list!.query }) : t('collection.count', { count: list!.total })) : '';
  const wantsTile = !!(p.promo_heading || (p.promo_image && typeof p.promo_image === 'object' && p.promo_image.url));
  // a feature tile spans two columns, so the cards pack around it (dense) and the stagger is left out
  const listClass = rail ? 'hg-rail' : wantsTile ? 'hg-grid hg-dense' : p.stagger === 'offset' && !main ? 'hg-grid hg-stagger' : 'hg-grid';
  // the merchant's feature tile among the cards (a photo, heading, text and link), only when it has a heading or a photo
  const tile = { photo: p.promo_image && typeof p.promo_image === 'object' && p.promo_image.url ? p.promo_image : null, href: safeUrl(p.promo_href) };
  const promoAt = p.promo_position === 'after 6' ? 6 : p.promo_position === 'after 3' ? 3 : 0;
  const promoBody = (
    <>
      {tile.photo ? <span className="uk-media"><Image image={tile.photo} alt="" sizes="(max-width: 600px) 100vw, 50vw" /></span> : null}
      {p.promo_heading ? <span className="uk-title" style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 'clamp(30px, 3.6vw, 60px)', fontWeight: 700, lineHeight: 0.9, textTransform: 'uppercase' }}>{p.promo_heading}</span> : null}
      {p.promo_text ? <span style={{ display: 'block', maxWidth: 420, marginTop: 10, fontSize: 'var(--uk-text-sm)', lineHeight: 1.45 }}>{p.promo_text}</span> : null}
      {p.promo_link_label ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', color: tile.photo || (!black && !own) ? 'var(--uk-color-highlight)' : 'inherit' }}>{p.promo_link_label}<Icon name="arrow" size={16} /></span> : null}
    </>
  );
  const promo = p.promo_heading || tile.photo ? (
    tile.href
      ? <a className={tile.photo ? 'hg-promo-tile hg-promo-tile--photo' : 'hg-promo-tile'} href={tile.href} style={{ '--hg-shade': '#000000', minHeight: rail ? 'clamp(360px, 36vw, 560px)' : undefined }}>{promoBody}</a>
      : <div className={tile.photo ? 'hg-promo-tile hg-promo-tile--photo' : 'hg-promo-tile'} style={{ '--hg-shade': '#000000', minHeight: rail ? 'clamp(360px, 36vw, 560px)' : undefined }}>{promoBody}</div>
  ) : null;
  return (
    <section
      id={main ? anchor : undefined}
      style={{
        padding: `${head || main ? 'var(--uk-section-sm)' : 'var(--uk-space-6)'} 0 var(--uk-section-sm)`, background: black ? 'var(--uk-color-heading)' : muted ? 'var(--uk-color-muted-bg)' : undefined,
        color: black ? 'var(--uk-color-bg)' : undefined, ...sectionColours(p),
        // the section's ink and paper, read here before a black band turns the tokens round on its inner box
        '--hg-ink': black ? 'var(--uk-color-bg)' : 'var(--uk-color-heading)', '--hg-paper': black ? 'var(--uk-color-heading)' : 'var(--uk-color-bg)', '--hg-on-sale': 'var(--uk-color-bg)', '--hg-on-acid': '#0b0b0b', '--hg-on-photo': '#ffffff',
      }}
    >
      <div
        className="uk-container uk-container--wide"
        style={{
          '--uk-color-heading': black ? 'var(--hg-ink)' : undefined, '--uk-color-ink': black ? 'var(--hg-ink)' : undefined, '--uk-color-bg': black ? 'var(--hg-paper)' : undefined,
          '--uk-color-text-muted': black ? 'color-mix(in srgb, var(--hg-ink) 72%, transparent)' : undefined, '--uk-color-tile': black ? 'color-mix(in srgb, var(--hg-ink) 10%, var(--hg-paper))' : undefined,
          '--uk-color-outline': black ? 'var(--hg-ink)' : undefined, '--uk-color-line': black ? 'color-mix(in srgb, var(--hg-ink) 22%, transparent)' : undefined,
          '--uk-color-accent': black ? 'var(--uk-color-highlight)' : undefined, '--uk-color-on-accent': black ? '#0b0b0b' : undefined, '--uk-color-accent-text': black ? 'var(--uk-color-highlight)' : undefined,
        }}
      >
        {searching && p.search_box === 'show' ? (
          <div style={{ maxWidth: 720, marginBottom: 'var(--uk-space-6)' }}>
            <SearchBox query={list?.query} labels={searchLabels} />
          </div>
        ) : null}
        {head ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px 24px', marginBottom: 'clamp(20px, 2.6vw, 36px)' }}>
            <div style={{ display: 'grid', gap: 8 }}>
              {p.eyebrow ? <p className="uk-eyebrow" style={{ margin: 0 }}>{p.eyebrow}</p> : null}
              {p.heading ? <h2 className="uk-heading" style={{ margin: 0, fontSize: 'clamp(36px, 5.4vw, 80px)', lineHeight: 0.9 }}>{p.heading}</h2> : null}
            </div>
            {to.all ? (
              <a href={to.all} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, paddingBottom: 4, borderBottom: '2px solid currentColor', fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--uk-color-ink)', textDecoration: 'none' }}>
                {p.link_label}
                <Icon name="arrow" size={16} />
              </a>
            ) : null}
          </div>
        ) : null}
        {main ? (
          <div className="hg-bar" style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px 20px', padding: '8px 0', borderTop: '2px solid var(--uk-color-heading)', borderBottom: '2px solid var(--uk-color-heading)', marginBottom: 'var(--uk-space-6)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 24px' }}>
              {filters && t('filter.button') ? (
                <details className="hg-filter">
                  <summary style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minHeight: 44, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase' }}>
                    <Icon name="sliders" size={18} />
                    {chosen ? `${t('filter.button')} (${chosen})` : t('filter.button')}
                    <Icon name="chevron" size={16} />
                  </summary>
                  <div className="hg-filter-panel">
                    <FilterForm list={list} anchor={anchor} labels={{ apply: t('common.apply'), min: t('filter.min'), max: t('filter.max'), count: t('filter.count_word'), remove: t('filter.remove') }} />
                  </div>
                </details>
              ) : null}
              {countText ? <p style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--uk-color-text-muted)' }}>{countText}</p> : null}
            </div>
            {p.show_sort !== 'hide' && items.length ? <SortSelect list={list} anchor={anchor} labels={sortLabels} /> : null}
            {chips.length ? (
              <ul className="hg-chips" style={{ flexBasis: '100%', display: 'flex', flexWrap: 'wrap', gap: 8, margin: '2px 0 4px', padding: 0, listStyle: 'none' }}>
                {chips.map((c, i) => (
                  <li key={i}>
                    <a href={c.href} rel="nofollow">
                      {t('filter.remove') ? <span className="uk-visually-hidden">{`${t('filter.remove')} `}</span> : null}
                      {c.label}
                      <span aria-hidden="true">×</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        {items.length ? (
          <ul
            className={listClass}
            style={{ '--hg-cols': String(rail ? Math.min(cols, 4) : cols), '--hg-cols-md': String(Math.min(cols, 3)), '--hg-cols-sm': p.phone_columns === '1' ? '1' : '2', '--hg-offset': 'clamp(40px, 6vw, 96px)' }}
          >
            {items.map((x, i) => [
              promo && promoAt === i ? <li key="promo" className="hg-promo">{promo}</li> : null,
              <li key={x.id}><Card p={x} look={look} priority={main && i < cols} /></li>,
            ])}
            {promo && promoAt >= items.length ? <li key="promo" className="hg-promo">{promo}</li> : null}
          </ul>
        ) : (
          <p style={{ margin: 'var(--uk-space-6) 0', fontSize: 'var(--uk-text-md)', color: 'var(--uk-color-text-muted)' }}>
            {searching ? (list?.query ? t('search.empty') : '') : chosen ? t('filter.empty') : t('collection.empty')}
          </p>
        )}
        {main && list!.pages > 1 && (list!.prev_url || list!.next_url) ? (
          <div style={{ marginTop: 'var(--uk-space-7)' }}>
            <Pagination list={list} prev={t('pagination.previous')} next={t('pagination.next')} label={t('pagination.label')} page={t('pagination.page')} of={t('pagination.of')} anchor={anchor} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
