import { useId } from 'react';
import type { ReactElement } from 'react';
import type { ImageData, PageData, ProductData, SiteInfo, Translate } from 'ui-kit';
import { AppEmbed, Breadcrumbs, Field, Icon, Image, NewsletterFields, newsletterOpen, Notice, ProductForm, QuickAdd, quickAddable, RichText } from 'ui-kit';

// The product page for apparel and drops. Everything about the product is Swell's: name, photos, price, sizes and colours
// (sold-out choices stay visible, struck through), stock, description, attributes and category. Photos: a big grid on
// wide screens (each opens full size), a swipe row on phones; the chosen variant's own photo leads. Beside them, kept in
// view while the photos scroll: the trail, the name, a sale badge from Swell's two prices, the buy form, the size guide,
// a back-in-stock app's sign-up when the choice is sold out, the merchant's promises, then folding panels (description,
// details from the product's attributes, the merchant's own notes).
//   Drops: when the product's drop date attribute is still ahead, the page says "Coming soon", shows the time left and
//   the release time, and (unless set otherwise) puts the drop alerts sign-up where the buy button goes. That is a
//   display only: Swell can't lock a product until a time, so keep drop products inactive until release, by hand or
//   with a drop app. The time left is worked out when the page is made (right to a minute or two).
//   Size guide: the merchant's own table (column headings and rows), a measuring photo and note, and a content page's
//   text, in a fold under the size choices; none of it is made up, so there is no guide until the merchant adds one.
//   Back in stock: an installed app's widget (its app id and widget id below), shown only when the product or the chosen
//   variant can't be bought; nothing without the app.
//   The theme's own settings (site.theme_settings): the quantity box, the phone buy bar, the sale badge, the drop date's
//   attribute and time zone, and the buy button before a release. The buy box holds under a sticky header
//   (ui-kit's --uk-header-sticky: the header's height while it sticks, else 0).
export const schema = {
  label: 'Product showcase',
  fields: [
    { id: 'product', type: 'product', label: 'Product', default: 'current' },
    { id: 'gallery', type: 'select', label: 'Photos (wide screens)', options: ['grid', 'stack', 'single'], default: 'grid' },
    { id: 'time_zone', type: 'text', label: 'Drop dates\' time zone (now a theme setting)', retired: true },
    { id: 'size_title', type: 'text', label: 'Size guide: columns after the size (comma-separated)', default: 'Chest, Length, Sleeve' },
    {
      id: 'size_rows', type: 'list', label: 'Size guide: rows', max: 12,
      item: [
        { id: 'size', type: 'text', label: 'Size' },
        { id: 'a', type: 'text', label: 'Column 1' },
        { id: 'b', type: 'text', label: 'Column 2' },
        { id: 'c', type: 'text', label: 'Column 3' },
        { id: 'd', type: 'text', label: 'Column 4' },
      ],
      default: [],
    },
    { id: 'size_note', type: 'text', label: 'Size guide: note (units, fit, the model\'s size)' },
    { id: 'size_image', type: 'image', label: 'Size guide: measuring photo' },
    { id: 'size_page', type: 'content_page', label: 'Size guide: a page\'s text' },
    { id: 'restock_app', type: 'text', label: 'Back in stock app (its id)' },
    { id: 'restock_block', type: 'text', label: 'Back in stock widget (its id)' },
    {
      id: 'points', type: 'list', label: 'Promises', max: 4,
      item: [
        { id: 'icon', type: 'select', label: 'Icon', options: ['truck', 'return', 'shield', 'box', 'clock', 'check'], default: 'check' },
        { id: 'text', type: 'text', label: 'Text' },
      ],
      default: [],
    },
    { id: 'description_title', type: 'text', label: 'Description panel title', default: 'Description' },
    { id: 'details_title', type: 'text', label: 'Details panel title (the product\'s attributes)', default: 'Details' },
    {
      id: 'panels', type: 'list', label: 'More panels on every product (shipping, care…)', max: 4,
      item: [
        { id: 'title', type: 'text', label: 'Title' },
        { id: 'body', type: 'textarea', label: 'Text' },
      ],
      default: [],
    },
  ],
  blocks: { types: ['text'], max: 4 },
} as const;

type Row = { size?: string; a?: string; b?: string; c?: string; d?: string };
type Props = {
  blocks?: ReactElement[]; // core text blocks, under the buy box
  t: Translate; site?: SiteInfo; product?: ProductData | null; gallery?: string;
  size_title?: string; size_rows?: Row[]; size_note?: string; size_image?: ImageData | null; size_page?: PageData | null; restock_app?: string; restock_block?: string;
  points?: { icon?: string; text?: string }[]; description_title?: string; details_title?: string; panels?: { title?: string; body?: string }[];
};

// ---- drop times (the same rules as the drop section's) ----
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
function fullDate(at: number, locale: string | undefined, zone: string): string {
  const fmt = (tag: string, z: string) => new Intl.DateTimeFormat(tag, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: z, timeZoneName: 'short' }).format(at);
  try {
    return fmt(locale || 'en-US', zone || 'UTC');
  } catch {
    return fmt('en-US', 'UTC');
  }
}

const APP_ID = /^[a-z0-9_-]{1,40}$/;
const BLOCK_ID = /^[a-z0-9_]{1,40}$/;
const ICONS = ['truck', 'return', 'shield', 'box', 'clock', 'check'] as const;

export const styles = `
& .ps-wrap { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(360px, 1fr); gap: clamp(28px, 4vw, 64px); align-items: start; }
& .ps-photos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
& .ps-stack { grid-template-columns: minmax(0, 1fr); }
& .ps-photo { position: relative; display: block; overflow: hidden; background: var(--uk-color-tile); cursor: zoom-in; }
& .ps-photo > img { width: 100%; height: 100%; object-fit: cover; }
& .ps-photo:focus-visible { outline: 3px solid var(--uk-color-ink); outline-offset: -3px; }
& .ps-buy { position: sticky; top: calc(var(--uk-header-sticky, 0px) + 24px); display: grid; gap: 22px; }
& .ps-buy .uk-product-form { gap: 20px; }
& .ps-buy .uk-product-price { font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 20px; font-weight: 700; letter-spacing: .02em; }
& .ps-buy .uk-option > legend { font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12px; letter-spacing: .14em; text-transform: uppercase; }
& .ps-buy .uk-choice > span { min-width: 52px; min-height: 46px; justify-content: center; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
& .ps-buy .uk-choice > input:checked + span { background: var(--uk-color-heading); border-color: var(--uk-color-heading); color: var(--uk-color-bg); }
& .ps-buy .uk-choice--unavailable > span { border-style: solid; background: linear-gradient(to top right, transparent calc(50% - 1px), var(--uk-color-outline) calc(50% - 1px), var(--uk-color-outline) calc(50% + 1px), transparent calc(50% + 1px)); text-decoration: none; color: var(--uk-color-text-subtle); }
& .ps-buy .uk-product-form > .uk-button { min-height: 58px; font-size: 15px; }
& .ps-panel { border-top: 2px solid var(--uk-color-heading); }
& .ps-panel:last-of-type { border-bottom: 2px solid var(--uk-color-heading); }
& .ps-panel > summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0; list-style: none; cursor: pointer; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
& .ps-panel > summary::-webkit-details-marker { display: none; }
& .ps-plus { display: inline-block; font-size: 22px; font-weight: 400; line-height: 1; }
& .ps-panel[open] > summary .ps-plus { transform: rotate(45deg); }
& .ps-guide[open] > summary .uk-icon:last-child { transform: rotate(180deg); }
& .ps-panel > div { padding: 0 0 18px; color: var(--uk-color-text-muted); }
& .ps-guide table { width: 100%; border-collapse: collapse; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; text-align: left; }
& .ps-guide th, & .ps-guide td { padding: 9px 8px; border-bottom: 1px solid var(--uk-color-line); white-space: nowrap; }
& .ps-guide thead th { border-bottom: 2px solid var(--uk-color-heading); color: var(--uk-color-heading); letter-spacing: .1em; text-transform: uppercase; font-size: 11px; }
& .ps-guide tbody th { color: var(--uk-color-heading); }
& .ps-digits { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0; padding: 0; list-style: none; }
& .ps-digits > li { display: grid; justify-items: center; gap: 4px; padding: 12px 6px 10px; box-shadow: inset 0 0 0 2px var(--uk-color-heading); }
& .ps-bar { display: none; }
@media (max-width: 989px) {
  & .ps-bar { display: flex; }
}
& .ps-bar .uk-button { min-height: 46px; padding: 0 18px; }
@media (prefers-reduced-motion: no-preference) {
  & .ps-photo > img { transition: transform .7s cubic-bezier(.2,.7,.2,1); }
  & .ps-photo:hover > img { transform: scale(1.03); }
  & .ps-panel > summary .uk-icon, & .ps-plus { transition: transform .2s ease; }
}
@media (max-width: 989px) {
  & .ps-wrap { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  & .ps-buy { position: static; }
  & .ps-photos { display: grid; grid-auto-flow: column; grid-auto-columns: 86%; grid-template-columns: none; gap: 8px; margin: 0 calc(var(--uk-gutter) * -1); padding: 0 var(--uk-gutter); overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 var(--uk-gutter); scrollbar-width: none; }
  & .ps-photos > li { scroll-snap-align: start; }
}
`;

export default function ProductShowcase(p: Props) {
  const { t, site } = p;
  const anchor = useId().replace(/[^\w-]/g, '');
  const item = p.product && typeof p.product === 'object' ? p.product : null;
  if (!item) return <>{p.blocks}</>; // no product: the merchant's text blocks alone
  const own = site?.page.kind === 'product' && item.url === site.page.path;
  const main = item.selected?.image ?? item.image;
  const photos = (Array.isArray(item.images) ? item.images : []).filter((x) => x && x.url);
  const ordered = main ? [main, ...photos.filter((x) => x.url !== main.url)] : photos;
  // the theme's settings (every one, defaults filled in); a value of the wrong kind, or none, is the schema's default
  const ts = site?.theme_settings ?? {};
  const zone = (typeof ts.drop_time_zone === 'string' ? ts.drop_time_zone : 'UTC').trim() || 'UTC';
  const dropAttr = typeof ts.drop_attribute === 'string' ? ts.drop_attribute : 'Drop date';
  const attr = dropAttr ? (item.attributes ?? []).find((a) => a && a.name.trim().toLowerCase() === dropAttr.trim().toLowerCase()) : undefined;
  const dropAt = attr ? dropTime(attr.values[0], zone) : null;
  const now = Date.now();
  const soon = dropAt !== null && dropAt > now;
  const left = soon ? dropAt! - now : 0;
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const minutes = Math.floor((left % 3_600_000) / 60_000);
  const lockBuy = soon && ts.drop_before_release !== 'buy';
  const sold = !!item.price && !item.available;
  const choiceSold = !!item.selected && !item.selected.available;
  const off = item.compare_at && item.price && item.compare_at.amount > 0 ? Math.round((1 - item.price.amount / item.compare_at.amount) * 100) : 0;
  // the sale badge (the theme setting sale_badge, as on the cards): the percent off, the word Sale, or none
  const saleText = sold || soon || ts.sale_badge === 'none' ? '' : ts.sale_badge === 'word' ? (item.compare_at && item.price && item.compare_at.amount > item.price.amount ? t('product.sale') : '')
    : off >= 1 && t('cards.sale_percent') ? t('cards.sale_percent', { percent: off }) : '';
  const attributes = (item.attributes ?? []).filter((a) => a && a.values.length && a !== attr);
  const points = (p.points ?? []).filter((x) => x && x.text);
  const panels = (p.panels ?? []).filter((x) => x && (x.title || x.body));
  const cols = (p.size_title ?? '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 4);
  const rows = (p.size_rows ?? []).filter((r) => r && r.size);
  const page = p.size_page && typeof p.size_page === 'object' ? p.size_page : null;
  const sizeImage = p.size_image && typeof p.size_image === 'object' && p.size_image.url ? p.size_image : null;
  const guide = rows.length > 0 || !!sizeImage || !!p.size_note || !!page?.content?.length;
  const restock = (sold || choiceSold) && p.restock_app && p.restock_block && APP_ID.test(p.restock_app) && BLOCK_ID.test(p.restock_block) ? { app: p.restock_app, block: p.restock_block } : null;
  const signup = lockBuy && newsletterOpen(site) && !!t('drop.notify');
  const labels = {
    add: t('product.add_to_cart'), sold_out: t('product.sold_out'), unavailable: t('product.unavailable'), preorder: t('product.preorder'), backorder: t('product.backorder'),
    was: t('product.was'), now: t('product.now'), quantity: ts.quantity_box === true ? t('common.quantity') : '', purchase: t('product.purchase_options'), one_time: t('product.one_time'),
    subscribe: t('product.subscribe'), trial: t('product.trial'), save: (percent: number) => t('product.save', { percent }),
    delivered: (every: string) => t('product.delivered', { every }), billed: (every: string) => t('product.billed', { every }),
    payments: (count: number) => t('product.payments', { count }), trial_then: (days: string, price: string) => t('product.trial_then', { days, price }),
    promise: t('product.promise'),
  };
  const photoClass = p.gallery === 'stack' ? 'ps-photos ps-stack' : 'ps-photos';
  // the phone buy bar: fixed at the foot of the window but stacked under this section, so it shows only once the buy box
  // has scrolled away (no script); a product with nothing to choose adds from it, any other jumps to the buy form
  const sizeOpt = (item.options ?? []).find((o) => o && /^(size|sizes|größe|taille|talla|taglia|maat)$/i.test(o.name.trim()));
  const onlySize = !!sizeOpt && (item.options ?? []).filter((o) => o.variant || o.required).every((o) => o === sizeOpt);
  const bar = ts.phone_buy_bar !== false && own && !lockBuy && item.available === true;
  const shown = p.gallery === 'single' ? ordered.slice(0, 1) : ordered;
  return (
    <>
    <section id={anchor} style={{ position: 'relative', zIndex: bar ? 2 : undefined, background: bar ? 'var(--uk-color-bg)' : undefined, padding: 'clamp(16px, 3vw, 40px) 0 var(--uk-section-md)' }}>
      <div className="uk-container uk-container--wide">
        <div className="ps-wrap">
          <div>
            {shown.length ? (
              <ul className={photoClass}>
                {shown.map((ph, i) => (
                  <li key={ph.url}>
                    <a className="ps-photo" href={ph.url} style={{ aspectRatio: '4 / 5' }} aria-label={t('product.photo', { number: i + 1 }) || undefined}>
                      <Image image={ph} alt={ph.alt && ph.alt !== item.name ? ph.alt : ''} sizes={p.gallery === 'stack' || p.gallery === 'single' ? '(max-width: 990px) 86vw, 58vw' : '(max-width: 990px) 86vw, 29vw'} priority={i === 0} variantImage={i === 0} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="uk-media" style={{ aspectRatio: '4 / 5', borderRadius: 0 }}><Icon name="bag" size={64} /></div>
            )}
          </div>
          <div className="ps-buy">
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                <Breadcrumbs items={[t('navigation.home') ? { name: t('navigation.home'), url: '/' } : null, item.category, { name: item.name, url: item.url }]} label={t('navigation.breadcrumb')} />
              </div>
              {soon || saleText || sold ? (
                <p style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: 0 }}>
                  {soon && t('drop.coming_soon') ? <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 11, padding: '5px 8px 4px', background: 'var(--uk-color-heading)', color: 'var(--uk-color-highlight)' }}>{t('drop.coming_soon')}</span> : null}
                  {saleText ? <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 11, padding: '5px 8px 4px', background: 'var(--uk-color-sale)', color: 'var(--uk-color-bg)' }}>{saleText}</span> : null}
                  {sold && t('product.sold_out') ? <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 11, padding: '5px 8px 4px', background: 'var(--uk-color-heading)', color: 'var(--uk-color-bg)' }}>{t('product.sold_out')}</span> : null}
                </p>
              ) : null}
              {own ? (
                <h1 className="uk-heading" style={{ margin: 0, fontSize: 'clamp(40px, 4.6vw, 76px)', lineHeight: 0.9, overflowWrap: 'anywhere' }}>{item.name}</h1>
              ) : (
                <h2 className="uk-heading" style={{ margin: 0, fontSize: 'clamp(36px, 4vw, 64px)', lineHeight: 0.9, overflowWrap: 'anywhere' }}>{item.name}</h2>
              )}
            </div>
            {soon ? (
              <div style={{ display: 'grid', gap: 12 }}>
                {t('drop.countdown') ? <p className="uk-visually-hidden">{t('drop.countdown', { days, hours, minutes })}</p> : null}
                <ul className="ps-digits" aria-hidden="true">
                  {[[days, t('drop.days', { count: days })], [hours, t('drop.hours', { count: hours })], [minutes, t('drop.minutes', { count: minutes })]].map(([n, unit], i) => (
                    <li key={i}>
                      <span style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 40, fontWeight: 700, lineHeight: 0.9, fontVariantNumeric: 'tabular-nums' }}>{String(n).padStart(2, '0')}</span>
                      <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 10 }}>{unit}</span>
                    </li>
                  ))}
                </ul>
                {t('drop.on') ? <p style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontSize: 12, margin: 0, fontWeight: 400 }}><time dateTime={new Date(dropAt!).toISOString()}>{t('drop.on', { date: fullDate(dropAt!, site?.locale, zone) })}</time></p> : null}
              </div>
            ) : null}
            {lockBuy ? (
              <div style={{ display: 'grid', gap: 12 }}>
                {item.price ? <p style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 20, fontWeight: 700 }}>{item.price.formatted}</p> : null}
                {signup ? (
                  <div>
                    <Notice notice={site?.notice} messages={{ subscribed: t('newsletter.subscribed'), subscribe_failed: t('newsletter.failed') }} />
                    <form method="post" action="/newsletter" style={{ display: 'grid', gap: 10 }}>
                      <NewsletterFields site={site} anchor={anchor} />
                      <Field label={t('newsletter.email')} name="email" type="email" required autocomplete="email" />
                      <button className="uk-button uk-button--primary uk-button--full" type="submit">{t('drop.notify')}</button>
                    </form>
                  </div>
                ) : t('drop.before') ? (
                  <p className="uk-button uk-button--secondary uk-button--full" aria-disabled="true" style={{ margin: 0, cursor: 'default' }}>{t('drop.before', { date: fullDate(dropAt!, site?.locale, zone) })}</p>
                ) : null}
              </div>
            ) : (
              <div id={`${anchor}-buy`}>
                <ProductForm product={item} labels={labels} primary={own} locale={site?.locale} />
                {p.blocks}
              </div>
            )}
            {guide && t('size_guide.title') ? (
              <details className="ps-panel ps-guide" style={{ borderBottom: '2px solid var(--uk-color-heading)' }}>
                <summary>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Icon name="ruler" size={18} />{t('size_guide.title')}</span>
                  <Icon name="chevron" size={18} />
                </summary>
                <div style={{ display: 'grid', gap: 14 }}>
                  {rows.length ? (
                    <div style={{ overflowX: 'auto' }}>
                      <table>
                        <thead>
                          <tr>
                            <th scope="col">{t('size_guide.size')}</th>
                            {cols.map((c, i) => <th key={i} scope="col">{c}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r, i) => (
                            <tr key={i}>
                              <th scope="row">{r.size}</th>
                              {cols.map((_, j) => <td key={j}>{[r.a, r.b, r.c, r.d][j] ?? ''}</td>)}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                  {p.size_note ? <p style={{ margin: 0, fontSize: 'var(--uk-text-sm)' }}>{p.size_note}</p> : null}
                  {sizeImage ? <div className="uk-media" style={{ borderRadius: 0, background: 'transparent' }}><Image image={sizeImage} sizes="420px" /></div> : null}
                  {page?.content?.length ? <div style={{ fontSize: 'var(--uk-text-sm)' }}><RichText value={page.content} /></div> : null}
                </div>
              </details>
            ) : null}
            {restock ? <AppEmbed app={restock.app} block={restock.block} props={{ product_id: item.id, variant_id: item.selected?.id ?? null, product_slug: item.slug }} minHeight={120} /> : null}
            {points.length ? (
              <ul style={{ display: 'grid', gap: 10, margin: 0, padding: 0, listStyle: 'none', fontSize: 'var(--uk-text-sm)' }}>
                {points.map((pt, i) => {
                  const icon = ICONS.find((x) => x === pt.icon) ?? 'check';
                  return (
                    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ flex: 'none', display: 'inline-grid', placeItems: 'center', width: 28, height: 28, background: 'var(--uk-color-highlight)', color: '#0b0b0b' }}><Icon name={icon} size={16} /></span>
                      {pt.text}
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <div>
              {item.description.length && p.description_title ? (
                <details className="ps-panel" open>
                  <summary>{p.description_title}<span className="ps-plus" aria-hidden="true">+</span></summary>
                  <div style={{ fontSize: 'var(--uk-text-md)', lineHeight: 1.6 }}><RichText value={item.description} /></div>
                </details>
              ) : null}
              {attributes.length && p.details_title ? (
                <details className="ps-panel">
                  <summary>{p.details_title}<span className="ps-plus" aria-hidden="true">+</span></summary>
                  <div>
                    <dl style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)', gap: '8px 16px', margin: 0, fontSize: 'var(--uk-text-sm)' }}>
                      {attributes.map((a) => [
                        <dt key={`t${a.id}`} style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontSize: 11, fontWeight: 400, color: 'var(--uk-color-text-subtle)' }}>{a.name}</dt>,
                        <dd key={`d${a.id}`} style={{ margin: 0, color: 'var(--uk-color-ink)' }}>{a.values.join(', ')}</dd>,
                      ])}
                    </dl>
                  </div>
                </details>
              ) : null}
              {panels.map((x, i) => (
                <details key={i} className="ps-panel">
                  <summary>{x.title}<span className="ps-plus" aria-hidden="true">+</span></summary>
                  <div><p style={{ margin: 0, whiteSpace: 'pre-line' }}>{x.body}</p></div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
    {bar ? (
      <div className="ps-bar" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1, alignItems: 'center', gap: 12, padding: '10px var(--uk-gutter) calc(10px + env(safe-area-inset-bottom))', background: 'var(--uk-color-bg)', borderTop: '2px solid var(--uk-color-heading)' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--uk-font-heading)', fontSize: 16, fontWeight: 700, lineHeight: 1.1, textTransform: 'uppercase', color: 'var(--uk-color-heading)' }}>{item.name}</p>
          {item.price ? <p style={{ margin: '2px 0 0', fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13 }}>{item.price.formatted}</p> : null}
        </div>
        {quickAddable(item) ? (
          <QuickAdd product={item} labels={{ add: t('product.add_to_cart'), choose: t('product.choose') }} variant="primary" />
        ) : (
          <a className="uk-button uk-button--primary" href={`#${anchor}-buy`}>{t('cards.choose_size') && onlySize ? t('cards.choose_size') : t('product.choose')}</a>
        )}
      </div>
    ) : null}
    </>
  );
}
