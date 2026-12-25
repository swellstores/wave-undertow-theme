import type { ReactElement } from 'react';
import type { ImageData, ProductList, Translate } from 'ui-kit';
import { safeUrl, sectionColours, SellList, ShoppableImage } from 'ui-kit';

// Shop the look: one big photo with product pins (the core's "Product pin" blocks: each pin a plain disclosure that opens
// the product's photo, name, price and quick add, no script), and beside it the look's words and its products as a
// short list with quick add (picked by hand, usually the same products as the pins). Without a photo the theme's art
// holds the place; with no products picked, the list is left out.
export const schema = {
  label: 'Shop the look',
  fields: [
    { id: 'image', type: 'image', label: 'Photo' },
    { id: 'eyebrow', type: 'text', label: 'Eyebrow', default: 'Shop the look' },
    { id: 'heading', type: 'text', label: 'Heading', default: 'Head to toe' },
    { id: 'text', type: 'textarea', label: 'Text' },
    { id: 'products', type: 'product_list', label: 'Products in the look', max: 6 },
    { id: 'link_label', type: 'text', label: 'Link label' },
    { id: 'link_href', type: 'url', label: 'Link' },
    { id: 'photo_side', type: 'select', label: 'Photo side', options: ['left', 'right'], default: 'left' },
    { id: 'shape', type: 'select', label: 'Photo shape', options: ['portrait', 'square', 'landscape'], default: 'portrait' },
    { id: 'tone', type: 'select', label: 'Background', options: ['page', 'muted', 'black'], default: 'muted' },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
  ],
  blocks: { types: ['hotspot'], max: 8 },
} as const;

type Props = {
  t: Translate; image?: ImageData | null; eyebrow?: string; heading?: string; text?: string; products?: ProductList | null; link_label?: string; link_href?: string;
  photo_side?: string; shape?: string; tone?: string; background_colour?: string; text_colour?: string; blocks: ReactElement[];
};

const SHAPES: Record<string, string> = { portrait: '4 / 5', square: '1 / 1', landscape: '3 / 2' };

export const styles = `
& .sl-wrap { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 80px); align-items: center; }
& .sl-right { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); }
& .sl-right .sl-photo { order: 2; }
& .sl-photo .uk-shoppable-media { aspect-ratio: var(--sl-shape); border-radius: 0; }
& .sl-photo .uk-shoppable { isolation: isolate; }
& .sl-photo .uk-shoppable > [data-block] { position: absolute; inset: 0; pointer-events: none; }
& .sl-photo .uk-hotspot { pointer-events: auto; }
& .sl-photo .uk-hotspot-pin { background: var(--uk-color-highlight); color: var(--uk-color-heading); box-shadow: 0 0 0 2px var(--uk-color-heading); }
& .sl-photo .uk-hotspot-pin::before { background: var(--uk-color-heading); }
& .sl-photo .uk-hotspot-card { border-radius: 0; box-shadow: 0 0 0 2px var(--uk-color-heading); }
& .sl-side .uk-sells { gap: 0; border-top: 2px solid var(--uk-color-heading); }
& .sl-side .uk-sell { padding: 12px 0; border-bottom: 1px solid var(--uk-color-line); }
& .sl-side .uk-sell-name { font-family: var(--uk-font-heading); font-size: 15px; font-weight: 600; letter-spacing: .02em; text-transform: uppercase; }
& .sl-side .uk-sell-text .uk-price { font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; font-weight: 400; }
@media (max-width: 860px) {
  & .sl-wrap, & .sl-right { grid-template-columns: minmax(0, 1fr); }
  & .sl-right .sl-photo { order: 0; }
}
`;

export default function ShopTheLook({ t, image, eyebrow, heading, text, products, link_label, link_href, photo_side = 'left', shape = 'portrait', tone = 'muted', blocks, ...colours }: Props) {
  const photo = image && typeof image === 'object' && image.url ? image : null;
  const hasProducts = Array.isArray(products?.items) && products!.items.length > 0;
  const own = sectionColours(colours);
  const black = tone === 'black' && !own;
  const muted = tone === 'muted' && !own;
  const to = { link: link_label ? safeUrl(link_href) : undefined };
  const shapeKey = shape || 'portrait';
  return (
    <section style={{ padding: 'var(--uk-section-md) 0', background: black ? 'var(--uk-color-heading)' : muted ? 'var(--uk-color-muted-bg)' : undefined, color: black ? 'var(--uk-color-bg)' : undefined, '--sl-ink': black ? 'var(--uk-color-bg)' : undefined, '--sl-paper': black ? 'var(--uk-color-heading)' : undefined, ...sectionColours(colours) }}>
      <div className="uk-container uk-container--wide">
        <div className={photo_side === 'right' ? 'sl-wrap sl-right' : 'sl-wrap'} style={{ '--sl-shape': SHAPES[shapeKey] ?? SHAPES.portrait }}>
          <div className="sl-photo">
            <ShoppableImage image={photo} sizes="(max-width: 860px) 100vw, 56vw">{blocks}</ShoppableImage>
          </div>
          <div
            className="sl-side"
            style={{
              display: 'grid', gap: 'clamp(14px, 1.8vw, 22px)', alignContent: 'center',
              // on black the tokens turn round here, so the list's names, prices, rules and buttons read (the pins keep theirs)
              '--uk-color-heading': black ? 'var(--sl-ink)' : undefined, '--uk-color-ink': black ? 'var(--sl-ink)' : undefined, '--uk-color-bg': black ? 'var(--sl-paper)' : undefined,
              '--uk-color-text-muted': black ? 'color-mix(in srgb, var(--sl-ink) 72%, transparent)' : undefined, '--uk-color-outline': black ? 'var(--sl-ink)' : undefined,
              '--uk-color-line': black ? 'color-mix(in srgb, var(--sl-ink) 22%, transparent)' : undefined, '--uk-color-sale': black ? 'var(--uk-color-highlight)' : undefined,
              '--uk-color-accent': black ? 'var(--uk-color-highlight)' : undefined, '--uk-color-on-accent': black ? '#0b0b0b' : undefined, '--uk-color-accent-text': black ? 'var(--uk-color-highlight)' : undefined,
            }}
          >
            {eyebrow ? <p className="uk-eyebrow" style={{ margin: 0, color: black ? 'var(--uk-color-highlight)' : undefined }}>{eyebrow}</p> : null}
            {heading ? <h2 className="uk-heading" style={{ margin: 0, fontSize: 'clamp(40px, 5.6vw, 92px)', lineHeight: 0.88, color: 'inherit' }}>{heading}</h2> : null}
            {text ? <p style={{ margin: 0, maxWidth: 480, fontSize: 'var(--uk-text-md)', lineHeight: 1.55, opacity: 0.86 }}>{text}</p> : null}
            {hasProducts ? (
              <SellList list={products} labels={{ add: t('product.quick_add'), choose: t('product.choose'), was: t('product.was'), now: t('product.now'), sold_out: t('product.sold_out'), rating: (average, count) => t('product.rated', { average, count }) }} />
            ) : null}
            {to.link ? <p style={{ margin: 0 }}><a className="uk-button uk-button--primary" href={to.link}>{link_label}</a></p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
