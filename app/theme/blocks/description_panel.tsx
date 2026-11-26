import type { SectionContext } from 'ui-kit';
import { RichText, sectionProduct } from 'ui-kit';

// A product section's block: the product's description in a folding panel, open at first. Nothing without a
// description or a title.
export const schema = {
  label: 'Description panel',
  icon: 'text',
  fields: [{ id: 'title', type: 'text', label: 'Title', default: 'Description' }],
} as const;

type Props = { section?: SectionContext; title?: string };

export default function DescriptionPanel({ section, title }: Props) {
  const item = sectionProduct(section);
  if (!item?.description.length || !title) return null;
  return (
    <details className="ps-panel" open>
      <summary>{title}<span className="ps-plus" aria-hidden="true">+</span></summary>
      <div style={{ fontSize: 'var(--uk-text-md)', lineHeight: 1.6 }}><RichText value={item.description} /></div>
    </details>
  );
}
