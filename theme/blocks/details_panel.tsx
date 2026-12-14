import type { SectionContext, SiteInfo } from 'ui-kit';
import { sectionProduct } from 'ui-kit';

// A product section's block: the product's attributes (all but its drop date, the theme setting drop_attribute) in a
// folding panel. Nothing without any or without a title.
export const schema = {
  label: 'Details panel',
  icon: 'list',
  fields: [{ id: 'title', type: 'text', label: 'Title', help: 'Heads the product\'s attributes.', default: 'Details' }],
} as const;

type Props = { site?: SiteInfo; section?: SectionContext; title?: string };

export default function DetailsPanel({ site, section, title }: Props) {
  const item = sectionProduct(section);
  if (!item || !title) return null;
  const d = site?.theme_settings?.drop_attribute;
  const drop = (typeof d === 'string' ? d : 'Drop date').trim().toLowerCase();
  const attributes = (item.attributes ?? []).filter((a) => a && a.values.length && !(drop && a.name.trim().toLowerCase() === drop));
  if (!attributes.length) return null;
  return (
    <details className="ps-panel">
      <summary>{title}<span className="ps-plus" aria-hidden="true">+</span></summary>
      <div>
        <dl style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)', gap: '8px 16px', margin: 0, fontSize: 'var(--uk-text-sm)' }}>
          {attributes.map((a) => [
            <dt key={`t${a.id}`} style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontSize: 11, fontWeight: 400, color: 'var(--uk-color-text-subtle)' }}>{a.name}</dt>,
            <dd key={`d${a.id}`} style={{ margin: 0, color: 'var(--uk-color-ink)' }}>{a.values.join(', ')}</dd>,
          ])}
        </dl>
      </div>
    </details>
  );
}
