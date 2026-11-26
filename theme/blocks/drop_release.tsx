import { useId } from 'react';
import type { ProductData, SectionContext, SiteInfo, Translate } from 'ui-kit';
import { Field, NewsletterFields, newsletterOpen, Notice, sectionProduct } from 'ui-kit';

// A product section's block: while the product's drop date (its drop date attribute) is still ahead, the time left and
// the release time; and, unless the theme setting says to sell before release, the price and the drop alerts sign-up
// (the store's newsletter) in place of the buy box, whose blocks the section then hides. That is a display only: Swell
// can't lock a product until a time, so keep drop products inactive until release. The time left is worked out when
// the page is made (right to a minute or two). Nothing for a product without a drop ahead.
export const schema = { label: 'Drop countdown', icon: 'calendar', fields: [] } as const;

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

const MONO = 'var(--uk-font-accent, var(--uk-font-body))';

export default function DropRelease({ t, site, section }: Props) {
  const anchor = useId().replace(/[^\w-]/g, '');
  const item = sectionProduct(section);
  if (!item) return null;
  const { zone, at, soon, lock } = dropState(item, site);
  if (!soon || at === null) return null;
  const left = at - Date.now();
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const minutes = Math.floor((left % 3_600_000) / 60_000);
  const signup = lock && newsletterOpen(site) && !!t('drop.notify');
  return (
    <>
      <div style={{ display: 'grid', gap: 12 }}>
        {t('drop.countdown') ? <p className="uk-visually-hidden">{t('drop.countdown', { days, hours, minutes })}</p> : null}
        <ul className="ps-digits" aria-hidden="true">
          {[[days, t('drop.days', { count: days })], [hours, t('drop.hours', { count: hours })], [minutes, t('drop.minutes', { count: minutes })]].map(([n, unit], i) => (
            <li key={i}>
              <span style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 40, fontWeight: 700, lineHeight: 0.9, fontVariantNumeric: 'tabular-nums' }}>{String(n).padStart(2, '0')}</span>
              <span style={{ fontFamily: MONO, letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, fontSize: 10 }}>{unit}</span>
            </li>
          ))}
        </ul>
        {t('drop.on') ? <p style={{ fontFamily: MONO, letterSpacing: '.14em', textTransform: 'uppercase', fontSize: 12, margin: 0, fontWeight: 400 }}><time dateTime={new Date(at).toISOString()}>{t('drop.on', { date: fullDate(at, site?.locale, zone) })}</time></p> : null}
      </div>
      {lock ? (
        <div id={anchor} style={{ display: 'grid', gap: 12 }}>
          {item.price ? <p style={{ margin: 0, fontFamily: MONO, fontSize: 20, fontWeight: 700 }}>{item.price.formatted}</p> : null}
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
            <p className="uk-button uk-button--secondary uk-button--full" aria-disabled="true" style={{ margin: 0, cursor: 'default' }}>{t('drop.before', { date: fullDate(at, site?.locale, zone) })}</p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
