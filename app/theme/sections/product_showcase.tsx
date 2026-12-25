import type { ReactElement } from 'react';
import { useId } from 'react';
import type { ProductData, SiteInfo, Translate } from 'ui-kit';
import { Icon, Image, pricesHiddenFor, ProductInfo, QuickAdd, quickAddable } from 'ui-kit';

// The product page for apparel and drops. Everything about the product is Swell's: name, photos, price, sizes and colors
// (sold-out choices stay visible, struck through), stock, description, attributes and category. Photos: a big grid on
// wide screens (each opens full size), a swipe row on phones; the chosen variant's own photo leads. Beside them, kept in
// view while the photos scroll: the buy box, blocks (2026-11-25) in the order the merchant sets: by default the trail,
// the badges (coming soon, the sale from Swell's two prices, sold out), the name, the drop countdown, the price,
// options, purchase choices, quantity and buy buttons (one product form wherever they sit: ui-kit ProductInfo), the size
// guide, a back-in-stock app's sign-up when the choice is sold out, then folding panels (description, details from the
// product's attributes); promises, the merchant's own panels (collapsible rows), text and app blocks go anywhere. The
// buy buttons can be hidden, never removed.
//   Drops: when the product's drop date attribute is still ahead, the Drop countdown block shows the time left and the
//   release time and (unless set otherwise) the drop alerts sign-up, and this section hides the buy box's blocks (the
//   price, options, purchase choices, quantity and buy buttons). That is a display only: Swell can't lock a product
//   until a time, so keep drop products inactive until release, by hand or with a drop app.
//   The theme's own settings (site.theme_settings): the quantity box (the Quantity block shows only with it on), the
//   phone buy bar, the sale badge, the drop date's attribute and time zone, and the buy button before a release. The buy
//   box holds under a sticky header (ui-kit's --uk-header-sticky: the header's height while it sticks, else 0). The
//   retired fields are what blocks hold now; a template from before blocks gets the default blocks with its old values
//   carried into them (migrate).
export const schema = {
  label: 'Product showcase',
  fields: [
    { id: 'product', type: 'product', label: 'Product', default: 'current' },
    { id: 'gallery', type: 'select', label: 'Photos', help: 'For wide screens.', options: ['grid', 'stack', 'single'], default: 'grid' },
    { id: 'time_zone', type: 'text', label: 'Drop dates\' time zone (now a theme setting)', retired: true },
    { id: 'size_title', type: 'text', label: 'Size guide: columns after the size (comma-separated)', retired: true },
    {
      id: 'size_rows', type: 'list', label: 'Size guide: rows', max: 12, retired: true,
      item: [
        { id: 'size', type: 'text', label: 'Size' },
        { id: 'a', type: 'text', label: 'Column 1' },
        { id: 'b', type: 'text', label: 'Column 2' },
        { id: 'c', type: 'text', label: 'Column 3' },
        { id: 'd', type: 'text', label: 'Column 4' },
      ],
    },
    { id: 'size_note', type: 'text', label: 'Size guide: note (units, fit, the model\'s size)', retired: true },
    { id: 'size_image', type: 'image', label: 'Size guide: measuring photo', retired: true },
    { id: 'size_page', type: 'content_page', label: 'Size guide: a page\'s text', retired: true },
    { id: 'restock_app', type: 'text', label: 'Back in stock app (its id)', retired: true },
    { id: 'restock_block', type: 'text', label: 'Back in stock widget (its id)', retired: true },
    {
      id: 'points', type: 'list', label: 'Promises', max: 4, retired: true,
      item: [
        { id: 'icon', type: 'select', label: 'Icon', options: ['truck', 'return', 'shield', 'box', 'clock', 'check'], default: 'check' },
        { id: 'text', type: 'text', label: 'Text' },
      ],
    },
    { id: 'description_title', type: 'text', label: 'Description panel title', retired: true },
    { id: 'details_title', type: 'text', label: 'Details panel title (the product\'s attributes)', retired: true },
    {
      id: 'panels', type: 'list', label: 'More panels on every product (shipping, care…)', max: 4, retired: true,
      item: [
        { id: 'title', type: 'text', label: 'Title' },
        { id: 'body', type: 'textarea', label: 'Text' },
      ],
    },
  ],
  blocks: {
    types: [
      'product_breadcrumbs', 'product_badges', 'product_title', 'product_rating', 'drop_release', 'product_price', 'variant_picker', 'purchase_options', 'product_quantity',
      'add_to_cart', 'size_guide', 'restock_alert', 'promises', 'description_panel', 'details_panel', 'collapsible_row', 'product_stock', 'pairs_with', 'text', 'app_block',
    ],
    max: 30,
    default: [
      { type: 'product_breadcrumbs' }, { type: 'product_badges' }, { type: 'product_title' }, { type: 'drop_release' }, { type: 'product_price' }, { type: 'variant_picker' },
      { type: 'purchase_options' }, { type: 'product_quantity' }, { type: 'add_to_cart' }, { type: 'size_guide', props: { size_title: 'Chest, Length, Sleeve', size_rows: [] } },
      { type: 'restock_alert' }, { type: 'description_panel', props: { title: 'Description' } }, { type: 'details_panel', props: { title: 'Details' } },
    ],
    required: ['add_to_cart'],
    migrate: [
      { block: 'size_guide', props: { size_title: 'size_title', size_rows: 'size_rows', size_note: 'size_note', size_image: 'size_image', size_page: 'size_page' } },
      { block: 'restock_alert', props: { restock_app: 'restock_app', restock_block: 'restock_block' } },
      { add: 'promises', props: { points: 'points' }, after: 'restock_alert' },
      { block: 'description_panel', props: { title: 'description_title' } },
      { block: 'details_panel', props: { title: 'details_title' } },
      { add: 'collapsible_row', items: 'panels', props: { title: 'title', text: 'body' }, set: { open: 'closed' }, after: 'details_panel' },
    ],
  },
} as const;

type Props = {
  blocks?: ReactElement[]; // the buy box's blocks
  t: Translate; site?: SiteInfo; product?: ProductData | null; gallery?: string;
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
export const styles = `
& .ps-wrap { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(360px, 1fr); gap: clamp(28px, 4vw, 64px); align-items: start; }
& .ps-photos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
& .ps-stack { grid-template-columns: minmax(0, 1fr); }
& .ps-photo { position: relative; display: block; overflow: hidden; background: var(--uk-color-tile); cursor: zoom-in; }
& .ps-photo > img { width: 100%; height: 100%; object-fit: cover; }
& .ps-photo:focus-visible { outline: 3px solid var(--uk-color-ink); outline-offset: -3px; }
& .ps-buy { position: sticky; top: calc(var(--uk-header-sticky, 0px) + 24px); }
& .ps-buy .uk-product-info > :is(div:not([data-block]):not(.uk-product-rows), [data-block-type="product_badges"]) + :is(div:not([data-block]):not(.uk-product-rows), [data-block-type="product_badges"]) { margin-top: -10px; }
& .ps-buy .uk-product-info > div:not([data-block]):not(.uk-product-rows) { display: grid; gap: 12px; }
& .ps-buy .uk-product-info > div:not([data-block]) > [data-block]:empty, & .ps-buy .uk-product-info > div:not([data-block]):not(:has(> [data-block]:not(:empty))) { display: none; }
& .ps-buy .uk-product-parts { gap: 20px; }
& .ps-buy .uk-product-trail { margin-bottom: 0; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12px; letter-spacing: .08em; text-transform: uppercase; }
& .ps-buy [data-block-type="product_title"] > .uk-heading { margin: 0; font-size: clamp(36px, 4vw, 64px); line-height: .9; overflow-wrap: anywhere; }
& .ps-buy [data-block-type="product_title"] > h1.uk-heading { font-size: clamp(40px, 4.6vw, 76px); }
& .ps-buy [data-block-type="drop_release"] { gap: 22px; }
& .ps-buy .uk-product-info > [data-block-type="product_price"] ~ :is([data-block-type="variant_picker"], [data-block-type="purchase_options"], [data-block-type="product_quantity"], [data-block-type="add_to_cart"]) { margin-top: -2px; }
& .ps-noqty [data-block-type="product_quantity"], & .ps-locked :is([data-block-type="product_price"], [data-block-type="variant_picker"], [data-block-type="purchase_options"], [data-block-type="product_quantity"], [data-block-type="add_to_cart"]) { display: none !important; }
& .ps-buy .uk-product-price { font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 20px; font-weight: 700; letter-spacing: .02em; }
& .ps-buy .uk-option > legend, & .ps-buy .uk-field > .uk-label { font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
& .ps-buy .uk-choice > span { min-width: 52px; min-height: 46px; justify-content: center; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
& .ps-buy .uk-choice > input:checked + span { background: var(--uk-color-heading); border-color: var(--uk-color-heading); color: var(--uk-color-bg); }
& .ps-buy .uk-choice--unavailable > span { border-style: solid; background: linear-gradient(to top right, transparent calc(50% - 1px), var(--uk-color-outline) calc(50% - 1px), var(--uk-color-outline) calc(50% + 1px), transparent calc(50% + 1px)); text-decoration: none; color: var(--uk-color-text-subtle); }
& .ps-buy [data-block-type="add_to_cart"] > .uk-button { min-height: 58px; font-size: 15px; }
& :is(.ps-panel, .ps-buy .uk-product-rows .uk-disclosure) { border-top: 2px solid var(--uk-color-heading); border-bottom: 0; }
& .ps-buy .uk-product-rows { border-top: 0; }
& .ps-buy .uk-product-info > :is([data-block-type$="_panel"], .uk-product-rows):not(:empty) ~ :is([data-block-type$="_panel"], .uk-product-rows) { margin-top: -22px; }
& .ps-buy .uk-product-info > :is([data-block-type$="_panel"], .uk-product-rows):not(:has(~ :is([data-block-type$="_panel"], .uk-product-rows):not(:empty))) :is(.ps-panel, [data-block]:last-child > .uk-disclosure) { border-bottom: 2px solid var(--uk-color-heading); }
& :is(.ps-panel, .ps-buy .uk-product-rows .uk-disclosure) > summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0; list-style: none; cursor: pointer; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
& .ps-panel > summary::-webkit-details-marker { display: none; }
& .ps-plus { display: inline-block; font-size: 22px; font-weight: 400; line-height: 1; }
& .ps-panel[open] > summary .ps-plus { transform: rotate(45deg); }
& .ps-buy .uk-product-rows .uk-disclosure > summary .uk-icon { display: none; }
& .ps-buy .uk-product-rows .uk-disclosure > summary::after { content: "+"; font-size: 22px; font-weight: 400; line-height: 1; }
& .ps-buy .uk-product-rows .uk-disclosure[open] > summary::after { transform: rotate(45deg); }
& .ps-buy .uk-product-rows .uk-disclosure > :not(summary) { margin: 0; padding: 0 0 18px; }
& .ps-guide[open] > summary .uk-icon:last-child { transform: rotate(180deg); }
& .ps-panel > div { padding: 0 0 18px; color: var(--uk-color-text-muted); }
& .ps-buy .uk-promises { gap: 10px; padding: 0; background: none; color: inherit; }
& .ps-buy .uk-promise-icon { place-items: center; width: 28px; height: 28px; background: var(--uk-color-highlight); color: var(--uk-color-ink); }
& .ps-buy .uk-promise-icon svg { width: 16px; height: 16px; }
& .ps-guide table { width: 100%; border-collapse: collapse; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; text-align: start; }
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
& .ps-photos:has(> li:only-child) { grid-template-columns: minmax(0, 1fr); }
`;

export default function ProductShowcase(p: Props) {
  const { t, site } = p;
  const anchor = useId().replace(/[^\w-]/g, '');
  const item = p.product && typeof p.product === 'object' ? p.product : null;
  if (!item) return <section className="uk-if-blocks"><div className="uk-container uk-container--wide"><div className="uk-product-info">{p.blocks}</div></div></section>; // no product: the merchant’s text blocks alone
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
  const lockBuy = dropAt !== null && dropAt > Date.now() && ts.drop_before_release !== 'buy';
  const hidden = pricesHiddenFor(site, t('product.sign_in_prices'), { label: t('product.prices_pending'), href: site?.theme_settings?.apply_page });
  const photoClass = p.gallery === 'stack' ? 'ps-photos ps-stack' : 'ps-photos';
  // the phone buy bar: fixed at the foot of the window but stacked under this section, so it shows only once the buy box
  // has scrolled away (no script); a product with nothing to choose adds from it, any other jumps to the buy box
  const sizeOpt = (item.options ?? []).find((o) => o && /^(size|sizes|größe|taille|talla|taglia|maat)$/i.test(o.name.trim()));
  const onlySize = !!sizeOpt && (item.options ?? []).filter((o) => o.variant || o.required).every((o) => o === sizeOpt);
  const bar = ts.phone_buy_bar !== false && own && !lockBuy && item.available === true;
  const shown = p.gallery === 'single' ? ordered.slice(0, 1) : ordered;
  const buyClass = ['ps-buy', lockBuy ? 'ps-locked' : '', ts.quantity_box === true ? '' : 'ps-noqty'].filter(Boolean).join(' ');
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
                      <Image image={ph} alt={ph.alt && ph.alt !== item.name ? ph.alt : ''} sizes={p.gallery === 'stack' || shown.length === 1 ? '(max-width: 990px) 86vw, 58vw' : '(max-width: 990px) 86vw, 29vw'} priority={i === 0} variantImage={i === 0} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="uk-media" style={{ aspectRatio: '4 / 5', borderRadius: 0 }}><Icon name="bag" size={64} /></div>
            )}
          </div>
          <div id={`${anchor}-buy`} className={buyClass}>
            <ProductInfo product={item} primary={own} locale={site?.locale} pricesHidden={hidden} blocks={p.blocks} style={{ gap: 22 }} />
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
