import type { SectionContext } from 'ui-kit';
import { AppEmbed, sectionProduct } from 'ui-kit';

// A product section's block: an installed back-in-stock app's widget (its app id and widget id), shown only when the
// product or the chosen variant can't be bought; nothing without the app.
export const schema = {
  label: 'Back in stock',
  icon: 'package',
  fields: [
    { id: 'restock_app', type: 'text', label: 'Back in stock app', help: 'Enter the app\'s id.' },
    { id: 'restock_block', type: 'text', label: 'Back in stock widget', help: 'Enter the widget\'s id.' },
  ],
} as const;

type Props = { section?: SectionContext; restock_app?: string; restock_block?: string };

const APP_ID = /^[a-z0-9_-]{1,40}$/;
const BLOCK_ID = /^[a-z0-9_]{1,40}$/;

export default function RestockAlert({ section, restock_app, restock_block }: Props) {
  const item = sectionProduct(section);
  if (!item) return null;
  const sold = !!item.price && !item.available;
  const choiceSold = !!item.selected && !item.selected.available;
  if (!(sold || choiceSold) || !restock_app || !restock_block || !APP_ID.test(restock_app) || !BLOCK_ID.test(restock_block)) return null;
  return <AppEmbed app={restock_app} block={restock_block} props={{ product_id: item.id, variant_id: item.selected?.id ?? null, product_slug: item.slug }} minHeight={120} />;
}
