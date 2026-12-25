import type { ImageData, ProductData, ProductList, Translate } from 'ui-kit';
import { Image, Price, safeUrl, sectionColours } from 'ui-kit';

// A lookbook: the merchant's photos in an asymmetric grid (tall, wide and square tiles that interlock on a 12-column
// grid, two columns on a phone), each with its caption and, when the merchant picked products for the look, the matching
// product's name and price as a tag that links to it (the first product goes with the first photo, and so on). A tile
// links to its own link, else to its product. Without photos, the theme's art fills the tiles, so the layout reads
// before the shoot is in.
export const schema = {
  label: 'Lookbook grid',
  fields: [
    { id: 'eyebrow', type: 'text', label: 'Eyebrow', default: 'Lookbook' },
    { id: 'heading', type: 'text', label: 'Heading', default: 'The latest looks' },
    { id: 'text', type: 'textarea', label: 'Text' },
    { id: 'link_label', type: 'text', label: 'Link label' },
    { id: 'link_href', type: 'url', label: 'Link' },
    {
      id: 'tiles', type: 'list', label: 'Photos', max: 8,
      item: [
        { id: 'image', type: 'image', label: 'Photo' },
        { id: 'caption', type: 'text', label: 'Caption' },
        { id: 'link', type: 'url', label: 'Link', help: 'Leave empty to link to its product.' },
      ],
      default: [{ caption: 'Look 01' }, { caption: 'Look 02' }, { caption: 'Look 03' }, { caption: 'Look 04' }, { caption: 'Look 05' }],
    },
    { id: 'products', type: 'product_list', label: 'Products in the looks', help: 'List them in photo order.', max: 8 },
    { id: 'layout', type: 'select', label: 'Layout', options: ['mosaic', 'even'], default: 'mosaic' },
    { id: 'numbers', type: 'select', label: 'Tile numbers', options: ['show', 'hide'], default: 'show' },
    { id: 'tone', type: 'select', label: 'Background', options: ['page', 'black'], default: 'page' },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
  ],
} as const;

type Tile = { image?: ImageData | null; caption?: string; link?: string };
type Props = {
  t: Translate; eyebrow?: string; heading?: string; text?: string; link_label?: string; link_href?: string; tiles?: Tile[]; products?: ProductList | null; layout?: string;
  numbers?: string; tone?: string; background_colour?: string; text_colour?: string;
};

// Where each tile sits on the 12-column mosaic, by how many tiles there are: [columns, rows] in order. Two-row blocks
// interlock (a tall tile each side of two stacked ones), then wide pairs; a lone last tile runs the full width, so
// every count fills its rows.
const MOSAICS: [number, number][][] = [
  [],
  [[12, 2]],
  [[7, 2], [5, 2]],
  [[6, 2], [6, 1], [6, 1]],
  [[5, 2], [4, 1], [3, 2], [4, 1]],
  [[5, 2], [4, 1], [3, 2], [4, 1], [12, 1]],
  [[5, 2], [4, 1], [3, 2], [4, 1], [7, 1], [5, 1]],
  [[5, 2], [4, 1], [3, 2], [4, 1], [7, 1], [5, 1], [12, 1]],
  [[5, 2], [4, 1], [3, 2], [4, 1], [7, 1], [5, 1], [4, 2], [8, 2]],
];

export const styles = `
& .lb-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-rows: clamp(170px, 19vw, 320px); grid-auto-flow: dense; gap: clamp(8px, 1vw, 14px); margin: 0; padding: 0; list-style: none; }
& .lb-even { grid-auto-rows: auto; }
& .lb-tile { position: relative; isolation: isolate; overflow: hidden; background: var(--uk-color-tile); }
& .lb-tile .uk-media { position: absolute; inset: 0; border-radius: 0; background: var(--uk-color-muted-bg); }
& .lb-num { font-family: var(--uk-font-heading); font-size: clamp(80px, 14vw, 240px); font-weight: 700; line-height: .8; color: var(--uk-color-muted-bg); -webkit-text-stroke: 2px color-mix(in srgb, var(--uk-color-heading) 22%, transparent); }
& .lb-tile > a { position: absolute; inset: 0; z-index: 1; }
& .lb-tile > a:focus-visible { outline: 3px solid var(--uk-color-highlight); outline-offset: -3px; }
& .lb-cap { position: absolute; left: 0; right: 0; bottom: 0; z-index: 0; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px; padding: clamp(10px, 1.2vw, 16px); color: var(--uk-color-heading); pointer-events: none; }
& .lb-photo .lb-cap { background: linear-gradient(to top, color-mix(in srgb, var(--lb-shade) 62%, transparent), transparent); color: var(--lb-on-photo); }
& .lb-tag { display: grid; gap: 2px; padding: 8px 10px 7px; background: var(--uk-color-bg); color: var(--uk-color-heading); }
@media (prefers-reduced-motion: no-preference) {
  & .lb-tile .uk-media > img { transition: transform .8s cubic-bezier(.2,.7,.2,1); }
  & .lb-tile:hover .uk-media > img, & .lb-tile:focus-within .uk-media > img { transform: scale(1.05); }
  & .lb-tag { transition: transform .25s ease; }
  & .lb-tile:hover .lb-tag { transform: translateY(-3px); }
}
@media (max-width: 760px) {
  & .lb-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 46vw; }
  & .lb-grid > li { grid-column: span 1 !important; grid-row: span 1 !important; }
  & .lb-grid > li:nth-child(3n + 1), & .lb-grid > li:nth-child(3n + 2):last-child { grid-column: span 2 !important; grid-row: span 1 !important; }
  & .lb-even { grid-auto-rows: auto; }
}
`;

export default function LookbookGrid({ t, eyebrow, heading, text, link_label, link_href, tiles = [], products, layout = 'mosaic', numbers = 'show', tone = 'page', ...colours }: Props) {
  const list = (Array.isArray(tiles) ? tiles : []).filter((x) => x && (x.image?.url || x.caption || x.link)).slice(0, 8);
  if (!list.length) return null;
  const items: ProductData[] = Array.isArray(products?.items) ? products!.items.filter((x) => x && typeof x.id === 'string') : [];
  const black = tone === 'black' && !sectionColours(colours);
  const mosaic = layout !== 'even';
  const count = list.length;
  const plan = MOSAICS[count] ?? MOSAICS[8];
  const to = { all: link_label ? safeUrl(link_href) : undefined };
  return (
    <section style={{ padding: 'var(--uk-section-sm) 0', background: black ? 'var(--uk-color-heading)' : undefined, color: black ? 'var(--uk-color-bg)' : undefined, '--lb-on-photo': '#ffffff', '--lb-shade': '#000000', ...sectionColours(colours) }}>
      <div className="uk-container uk-container--wide">
        {eyebrow || heading || text || to.all ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px 32px', marginBottom: 'clamp(20px, 2.6vw, 36px)' }}>
            <div style={{ display: 'grid', gap: 10, maxWidth: 760 }}>
              {eyebrow ? <p className="uk-eyebrow" style={{ margin: 0, color: black ? 'var(--uk-color-highlight)' : undefined }}>{eyebrow}</p> : null}
              {heading ? <h2 className="uk-heading" style={{ margin: 0, fontSize: 'clamp(40px, 6.4vw, 104px)', lineHeight: 0.88, color: 'inherit' }}>{heading}</h2> : null}
              {text ? <p style={{ margin: 0, maxWidth: 560, fontSize: 'var(--uk-text-md)', lineHeight: 1.55, opacity: 0.86 }}>{text}</p> : null}
            </div>
            {to.all ? <a className="uk-button uk-button--secondary" href={to.all} style={{ color: 'inherit' }}>{link_label}</a> : null}
          </div>
        ) : null}
        <ul className={mosaic ? 'lb-grid' : 'lb-grid lb-even'}>
          {list.map((tile, i) => {
            const product = items[i] ?? null;
            const spot = plan[i] ?? [4, 1];
            const cell = { cols: mosaic ? spot[0] : 4, rows: mosaic ? spot[1] : 1, href: safeUrl(tile.link) ?? product?.url ?? undefined };
            const named = product ? `${product.name}${product.price ? `, ${product.price.formatted}` : ''}` : '';
            const label = [tile.caption, named].filter(Boolean).join(': ') || tile.image?.alt || t('lookbook.look', { number: i + 1 });
            return (
              <li key={i} className={tile.image?.url ? 'lb-tile lb-photo' : 'lb-tile'} style={{ gridColumn: `span ${cell.cols}`, gridRow: `span ${cell.rows}`, aspectRatio: mosaic ? undefined : '4 / 5' }}>
                <span className="uk-media">
                  {tile.image?.url ? (
                    <Image image={tile.image} alt={tile.image.alt || tile.caption || ''} sizes={`(max-width: 760px) ${cell.cols > 6 ? 100 : 50}vw, ${Math.round((cell.cols / 12) * 100)}vw`} />
                  ) : (
                    <span className="lb-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  )}
                </span>
                {cell.href ? <a href={cell.href}><span className="uk-visually-hidden">{label}</span></a> : null}
                {tile.caption || product || numbers !== 'hide' ? (
                  <div className="lb-cap" aria-hidden={cell.href ? 'true' : undefined}>
                    <p style={{ display: 'grid', gap: 2, margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase' }}>
                      {numbers !== 'hide' && tile.image?.url ? <span style={{ opacity: 0.75 }}>{String(i + 1).padStart(2, '0')}</span> : null}
                      {tile.caption ? <span>{tile.caption}</span> : null}
                    </p>
                    {product ? (
                      <span className="lb-tag">
                        <span style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 14, fontWeight: 600, lineHeight: 1.1, letterSpacing: '.02em', textTransform: 'uppercase' }}>{product.name}</span>
                        <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12 }}><Price price={product.price} compare={product.compare_at} labels={{ was: t('product.was'), now: t('product.now') }} /></span>
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
