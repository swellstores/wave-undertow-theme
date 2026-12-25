import type { CollectionData, SiteInfo, Translate } from 'ui-kit';
import { Breadcrumbs, Image, RichText } from 'ui-kit';

// A category page's opening: the trail, the category's name set huge, how many products it has (Swell's count, on its
// own page), its description, and its subcategories as a row of links; with the category's photo as a band behind the
// name, beside it, or not at all. All of it is the category's own data.
export const schema = {
  label: 'Category heading',
  fields: [
    { id: 'collection', type: 'collection', label: 'Category', default: 'current' },
    { id: 'image', type: 'select', label: 'Category photo', options: ['band', 'side', 'hide'], default: 'band' },
    { id: 'show_description', type: 'select', label: 'Description', options: ['show', 'hide'], default: 'show' },
    { id: 'show_children', type: 'select', label: 'Subcategories', options: ['show', 'hide'], default: 'show' },
  ],
} as const;

type Props = { t: Translate; site?: SiteInfo; collection?: CollectionData | null; image?: string; show_description?: string; show_children?: string };

// A heading's size, never wider than the page: the size asked for, or less when its longest word would not fit the
// container (about .62em a capital in the display face, generously). Never under 30px: a longer word breaks instead.
const fit = (text: string, size: string) => {
  const longest = Math.max(4, ...String(text).split(/\s+/).map((w) => w.length));
  return `max(30px, min(${size}, calc((100vw - 2 * var(--uk-gutter)) / ${(longest * 0.62).toFixed(2)})))`;
};

export const styles = `
& .ch-kids { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
& .ch-kids a { display: inline-flex; align-items: center; min-height: 38px; padding: 0 14px; box-shadow: inset 0 0 0 2px currentColor; color: inherit; text-decoration: none; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
& .ch-kids a:hover, & .ch-kids a[aria-current] { background: var(--uk-color-highlight); color: var(--ch-on-acid); box-shadow: inset 0 0 0 2px var(--ch-on-acid); }
& .ch-desc > :last-child { margin-bottom: 0; }
& .ch-band .uk-breadcrumbs ol, & .ch-band .uk-breadcrumbs [aria-current="page"] { color: inherit; }
@media (max-width: 760px) { & .ch-side { grid-template-columns: minmax(0, 1fr) !important; } }
`;

export default function CollectionHeading({ t, site, collection, image = 'band', show_description = 'show', show_children = 'show' }: Props) {
  const c = collection && typeof collection === 'object' ? collection : null;
  if (!c) return null;
  const photo = image !== 'hide' && c.image?.url ? c.image : null;
  const band = !!photo && image === 'band';
  const side = !!photo && image === 'side';
  const count = typeof c.count === 'number' && t('collection.count') ? t('collection.count', { count: c.count }) : '';
  const kids = show_children !== 'hide' ? (c.children ?? []).filter((k) => k && k.name && k.url) : [];
  const desc = show_description !== 'hide' && Array.isArray(c.description) && c.description.length ? c.description : null;
  const own = site?.page.kind === 'collection';
  const words = (
    <div style={{ display: 'grid', gap: 'clamp(12px, 1.6vw, 20px)', alignContent: 'end' }}>
      <div style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase' }}>
        <Breadcrumbs items={[t('navigation.home') ? { name: t('navigation.home'), url: '/' } : null, c.parent, { name: c.name, url: c.url }]} label={t('navigation.breadcrumb')} />
      </div>
      {own ? (
        <h1 className="uk-heading" style={{ margin: 0, overflowWrap: 'anywhere', fontSize: fit(c.name, 'clamp(48px, 11vw, 184px)'), lineHeight: 0.84, color: 'inherit' }}>{c.name}</h1>
      ) : (
        <h2 className="uk-heading" style={{ margin: 0, overflowWrap: 'anywhere', fontSize: fit(c.name, 'clamp(40px, 8vw, 136px)'), lineHeight: 0.84, color: 'inherit' }}>{c.name}</h2>
      )}
      {count ? <p style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase' }}>{count}</p> : null}
      {desc ? <div className="ch-desc" style={{ maxWidth: 620, fontSize: 'var(--uk-text-md)', lineHeight: 1.55, opacity: 0.88 }}><RichText value={desc} /></div> : null}
      {kids.length && t('collection.subcategories') ? (
        <nav aria-label={t('collection.subcategories')}>
          <ul className="ch-kids">
            {kids.map((k) => <li key={k.slug}><a href={k.url}>{k.name}</a></li>)}
          </ul>
        </nav>
      ) : null}
    </div>
  );
  return (
    <section className={band ? 'ch-band' : undefined} style={{ position: 'relative', padding: band ? 0 : 'clamp(24px, 4vw, 56px) 0 clamp(8px, 1.6vw, 20px)', overflow: 'hidden', isolation: 'isolate', color: band ? '#ffffff' : 'var(--uk-color-heading)', '--ch-on-acid': '#0b0b0b' }}>
      {band ? (
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1 }}>
          <div className="uk-media" style={{ position: 'absolute', inset: 0, borderRadius: 0 }}><Image image={photo} alt="" sizes="100vw" priority /></div>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,.2))' }} />
        </div>
      ) : null}
      <div className="uk-container uk-container--wide" style={{ padding: band ? 'clamp(120px, 16vw, 240px) var(--uk-gutter) clamp(28px, 4vw, 56px)' : undefined }}>
        {side ? (
          <div className="ch-side" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 'clamp(20px, 4vw, 64px)', alignItems: 'end' }}>
            {words}
            <div className="uk-media" style={{ aspectRatio: '4 / 3', borderRadius: 0 }}><Image image={photo} alt="" sizes="(max-width: 760px) 100vw, 40vw" priority /></div>
          </div>
        ) : words}
      </div>
    </section>
  );
}
