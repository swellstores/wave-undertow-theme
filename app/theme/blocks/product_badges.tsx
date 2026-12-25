import type { ProductData, SectionContext, SiteInfo, Translate } from 'ui-kit';
import { sectionProduct } from 'ui-kit';

// A product section's block: the product's badges, from the store: "Coming soon" while its drop date is ahead, the sale
// (the theme setting sale_badge: the percent off, the word Sale, or none) and "Sold out". Nothing without any.
export const schema = { label: 'Badges', icon: 'tag', fields: [] } as const;

type Props = { t: Translate; site?: SiteInfo; section?: SectionContext };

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
// The product's drop: its release time from the drop date attribute (theme settings drop_attribute and drop_time_zone),
// whether it is still ahead, and whether the buy box waits for it (theme setting drop_before_release).
function dropState(item: ProductData, site: SiteInfo | undefined) {
  const ts = site?.theme_settings ?? {};
  const zone = (typeof ts.drop_time_zone === 'string' ? ts.drop_time_zone : 'UTC').trim() || 'UTC';
  const dropAttr = typeof ts.drop_attribute === 'string' ? ts.drop_attribute : 'Drop date';
  const attr = dropAttr ? (item.attributes ?? []).find((a) => a && a.name.trim().toLowerCase() === dropAttr.trim().toLowerCase()) : undefined;
  const at = attr ? dropTime(attr.values[0], zone) : null;
  const soon = at !== null && at > Date.now();
  return { zone, attr, at, soon, lock: soon && ts.drop_before_release !== 'buy' };
}

export default function ProductBadges({ t, site, section }: Props) {
  const item = sectionProduct(section);
  if (!item) return null;
  const ts = site?.theme_settings ?? {};
  const { soon } = dropState(item, site);
  const sold = !!item.price && !item.available;
  const off = item.compare_at && item.price && item.compare_at.amount > 0 ? Math.round((1 - item.price.amount / item.compare_at.amount) * 100) : 0;
  const saleText = sold || soon || ts.sale_badge === 'none' ? '' : ts.sale_badge === 'word' ? (item.compare_at && item.price && item.compare_at.amount > item.price.amount ? t('product.sale') : '')
    : off >= 1 && t('cards.sale_percent') ? t('cards.sale_percent', { percent: off }) : '';
  if (!soon && !saleText && !sold) return null;
  return (
    <p style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: 0 }}>
      {soon && t('drop.coming_soon') ? <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 11, padding: '5px 8px 4px', background: 'var(--uk-color-heading)', color: 'var(--uk-color-highlight)' }}>{t('drop.coming_soon')}</span> : null}
      {saleText ? <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 11, padding: '5px 8px 4px', background: 'var(--uk-color-sale)', color: 'var(--uk-color-bg)' }}><bdi>{saleText}</bdi></span> : null}
      {sold && t('product.sold_out') ? <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 11, padding: '5px 8px 4px', background: 'var(--uk-color-heading)', color: 'var(--uk-color-bg)' }}>{t('product.sold_out')}</span> : null}
    </p>
  );
}
