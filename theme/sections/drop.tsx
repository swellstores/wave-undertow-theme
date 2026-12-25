import { useId } from 'react';
import type { ImageData, ProductData, ProductList, SiteInfo, Translate } from 'ui-kit';
import { CardRating, Field, Image, Icon, NewsletterFields, newsletterOpen, Notice, Price, QuickAdd, quickAddable, safeUrl, sectionColours } from 'ui-kit';

// A product drop: a countdown to the release, the drop's products as "coming soon" cards, then the same cards for sale
// once the time has passed, and "Sold out" when every one of them is gone. The release time is the merchant's: this
// section's own setting, else the earliest date still ahead in the products' drop date attribute (the latest one when
// they are all past). With neither, the drop is "date to be announced" and only its words and the sign-up show.
// The time left is worked out when the page is made (shoppers' pages are kept for a few minutes at most, so it is right
// to the minute or two), and the release time is always written out in full in the drop's time zone. Swell can't hide
// or lock products until a time: a product that is active can be bought before the countdown ends. Keep drop products
// inactive until the release (by hand, or with a drop app that activates them on time); the countdown is only a display.
// Before the release the sign-up asks for drop alerts (the store's newsletter), when the store takes sign-ups.
// The products' drop date attribute and the drop dates' time zone are the theme's own settings (site.theme_settings).
export const schema = {
  label: 'Drop countdown',
  fields: [
    { id: 'eyebrow', type: 'text', label: 'Eyebrow', default: 'Next drop' },
    { id: 'heading', type: 'text', label: 'Heading', default: 'Drop 01' },
    { id: 'text', type: 'textarea', label: 'Text before the release', default: 'Sign up and we\'ll email you when it goes live.' },
    { id: 'live_text', type: 'textarea', label: 'Text once live' },
    { id: 'release', type: 'text', label: 'Release time', help: 'For example, 2026-11-21 18:00. Leave empty to use the products\' drop dates.' },
    { id: 'time_zone', type: 'text', label: 'Time zone (now a theme setting)', retired: true },
    { id: 'products', type: 'product_list', label: 'The drop\'s products', help: 'Choose the drop\'s category.', max: 12, default: { from: 'all', sort: 'newest', limit: 4 } },
    { id: 'preview', type: 'select', label: 'Products before the release', options: ['show', 'blur', 'hide'], default: 'show' },
    { id: 'no_date', type: 'select', label: 'With no release time', options: ['announce', 'hide'], default: 'announce' },
    { id: 'image', type: 'image', label: 'Background photo' },
    { id: 'link_label', type: 'text', label: 'Link label', help: 'Shown once the drop is live.', default: 'Shop the drop' },
    { id: 'link_href', type: 'url', label: 'Link', help: 'Shown once the drop is live.', default: '/products' },
    { id: 'signup', type: 'select', label: 'Drop alerts sign-up', help: 'Shown before the release.', options: ['show', 'hide'], default: 'show' },
    { id: 'columns', type: 'select', label: 'Product columns', help: 'For desktop.', options: ['4', '3', '2'], default: '4' },
    { id: 'tone', type: 'select', label: 'Band colors', options: ['black', 'acid', 'page'], default: 'black' },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
  ],
} as const;

type Props = {
  t: Translate; site?: SiteInfo; eyebrow?: string; heading?: string; text?: string; live_text?: string; release?: string;
  products?: ProductList | null; preview?: string; no_date?: string; image?: ImageData | null; link_label?: string; link_href?: string; signup?: string; columns?: string; tone?: string;
  background_colour?: string; text_colour?: string;
};

// ---- drop times (the same rules as the product wall's) ----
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
// The release written out in the page's language and the drop's time zone: "Fri, Nov 21, 6:00 PM EST".
function fullDate(at: number, locale: string | undefined, zone: string): string {
  const fmt = (tag: string, z: string) => new Intl.DateTimeFormat(tag, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: z, timeZoneName: 'short' }).format(at);
  try {
    return fmt(locale || 'en-US', zone || 'UTC');
  } catch {
    return fmt('en-US', 'UTC');
  }
}

// A heading's size, never wider than the page: the size asked for, or less when its longest word would not fit the
// container (about .62em a capital in the display face, generously). Never under 30px: a longer word breaks instead.
const fit = (text: string, size: string) => {
  const longest = Math.max(4, ...String(text).split(/\s+/).map((w) => w.length));
  return `max(30px, min(${size}, calc(100cqi / ${(longest * 0.55).toFixed(2)})))`;
};

const attrOf = (p: ProductData, name: string) => (p.attributes ?? []).find((a) => a && a.name.trim().toLowerCase() === name.trim().toLowerCase());

export const styles = `
& .dr-digits { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(8px, 1.2vw, 16px); max-width: 640px; margin: 0; padding: 0; list-style: none; }
& .dr-digit { display: grid; gap: 6px; justify-items: center; padding: clamp(12px, 1.6vw, 20px) 8px clamp(10px, 1.2vw, 14px); box-shadow: inset 0 0 0 2px currentColor; }
& .dr-grid { display: grid; grid-template-columns: repeat(var(--dr-cols), minmax(0, 1fr)); gap: clamp(24px, 3vw, 40px) clamp(12px, 1.4vw, 20px); margin: 0; padding: 0; list-style: none; }
& .dr-card { position: relative; isolation: isolate; display: grid; gap: 10px; }
& .dr-card a.dr-name { color: inherit; text-decoration: none; }
& .dr-card a.dr-name::after { content: ""; position: absolute; inset: 0; z-index: 1; }
& .dr-card a.dr-name:focus-visible { outline: none; }
& .dr-card > .uk-card-rating { margin: -4px 0 0; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 11px; line-height: inherit; letter-spacing: .06em; color: inherit; }
& .dr-card > .uk-card-rating .uk-stars { color: inherit; }
& .dr-card > .uk-card-rating .uk-stars svg { width: 12px; height: 12px; }
& .dr-card > .uk-card-rating > .uk-stars + span { opacity: .7; }
& .dr-card:has(a.dr-name:focus-visible) { outline: 2px solid currentColor; outline-offset: 4px; }
& .dr-buy { position: relative; z-index: 2; }
& .dr-form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; max-width: 520px; }
& .dr-form .uk-field { flex: 1 1 220px; }
& .dr-photo .dr-form .uk-field { color: inherit; }
& .dr-live { display: inline-flex; align-items: center; gap: 10px; }
& .dr-live::before { content: ""; width: 10px; height: 10px; background: var(--uk-color-highlight); box-shadow: 0 0 0 2px currentColor; }
@media (prefers-reduced-motion: no-preference) {
  & .dr-live::before { animation: dr-blink 1.4s steps(2, jump-none) infinite; }
}
@keyframes dr-blink { 50% { opacity: .25; } }
@media (max-width: 989px) { & .dr-grid { grid-template-columns: repeat(min(var(--dr-cols), 3), minmax(0, 1fr)); } }
@media (max-width: 600px) { & .dr-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px; } & .dr-split { grid-template-columns: minmax(0, 1fr) !important; } }
`;

export default function Drop(p: Props) {
  const { t, site, eyebrow, heading, text, preview = 'show', signup = 'show', tone = 'black' } = p;
  const anchor = useId().replace(/[^\w-]/g, '');
  // the theme's settings (every one, defaults filled in); a value of the wrong kind, or none, is the schema's default
  const ts = site?.theme_settings ?? {};
  const zone = (typeof ts.drop_time_zone === 'string' ? ts.drop_time_zone : 'UTC').trim() || 'UTC';
  const dropAttr = typeof ts.drop_attribute === 'string' ? ts.drop_attribute : 'Drop date';
  const now = Date.now();
  const items = Array.isArray(p.products?.items) ? p.products!.items.filter((x) => x && typeof x.id === 'string') : [];
  const own = dropTime(p.release, zone);
  const dates = items.map((x) => dropTime(attrOf(x, dropAttr)?.values[0], zone)).filter((x): x is number => x !== null);
  const ahead = dates.filter((x) => x > now).sort((a, b) => a - b);
  const at = own ?? ahead[0] ?? (dates.length ? Math.max(...dates) : null);
  const state = at === null ? 'tba' : at > now ? 'soon' : items.length && items.every((x) => !!x.price && !x.available) ? 'gone' : 'live';
  if (state === 'tba' && p.no_date === 'hide') return null;
  // the words for the drop's moment: before it, the merchant's sign-up line; once live (or gone), their own line or none
  const words = state === 'soon' || state === 'tba' ? text : p.live_text;
  const left = state === 'soon' ? Math.max(0, at! - now) : 0;
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const minutes = Math.floor((left % 3_600_000) / 60_000);
  const showProducts = items.length > 0 && state !== 'tba' && !(state === 'soon' && preview === 'hide');
  const blur = state === 'soon' && preview === 'blur';
  // the section's own colors win over its tone; a black or acid band reads its ink and paper on the section, before its
  // inner boxes turn the tokens round (so badges and the countdown use the band's own two colors on any palette)
  const band = sectionColours(p) ? 'own' : tone;
  const black = band === 'black';
  const acid = band === 'acid';
  const turned = black || acid;
  const photo = p.image && typeof p.image === 'object' && p.image.url ? p.image : null;
  const to = { link: safeUrl(p.link_href) };
  const cols = Math.min(4, Math.max(2, Number(p.columns) || 4));
  const takesSignups = signup !== 'hide' && (state === 'soon' || state === 'tba') && newsletterOpen(site) && !!t('drop.notify');
  const status = state === 'soon' ? t('drop.starts_in') : state === 'live' ? t('drop.live') : state === 'gone' ? t('product.sold_out') : t('drop.tba');
  const digit = (n: number, label: string) => (
    <li className="dr-digit">
      <span style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 'clamp(40px, 6vw, 88px)', fontWeight: 700, lineHeight: 0.9, fontVariantNumeric: 'tabular-nums' }}>{String(n).padStart(2, '0')}</span>
      <span style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 11, fontWeight: 700, letterSpacing: '.16em', textTransform: 'uppercase', opacity: 0.8 }}>{label}</span>
    </li>
  );
  return (
    <section
      id={anchor}
      style={{
        padding: 0, background: black ? 'var(--uk-color-heading)' : acid ? 'var(--uk-color-highlight)' : undefined, color: black ? 'var(--uk-color-bg)' : acid ? '#0b0b0b' : undefined,
        ...sectionColours(p),
        '--dr-ink': black ? 'var(--uk-color-bg)' : acid ? '#0b0b0b' : 'var(--uk-color-heading)', '--dr-paper': black ? 'var(--uk-color-heading)' : acid ? 'var(--uk-color-highlight)' : 'var(--uk-color-bg)',
      }}
    >
      <div
        style={{
          position: 'relative', overflow: 'hidden', isolation: 'isolate',
          '--uk-color-heading': turned ? 'var(--dr-ink)' : undefined, '--uk-color-ink': turned ? 'var(--dr-ink)' : undefined, '--uk-color-bg': turned ? 'var(--dr-paper)' : undefined,
          '--uk-color-text-muted': turned ? 'color-mix(in srgb, var(--dr-ink) 76%, transparent)' : undefined, '--uk-color-outline': turned ? 'var(--dr-ink)' : undefined,
          '--uk-color-line': turned ? 'color-mix(in srgb, var(--dr-ink) 22%, transparent)' : undefined, '--uk-color-accent': black ? 'var(--uk-color-highlight)' : acid ? '#0b0b0b' : undefined,
          '--uk-color-on-accent': black ? '#0b0b0b' : acid ? 'var(--uk-color-highlight)' : undefined, '--uk-color-accent-text': turned ? 'var(--dr-ink)' : undefined,
        }}
      >
        {photo ? (
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1 }}>
            <div className="uk-media" style={{ position: 'absolute', inset: 0, borderRadius: 0 }}><Image image={photo} alt="" sizes="100vw" /></div>
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(calc(90deg * var(--uk-dir, 1)), rgba(0,0,0,.82), rgba(0,0,0,.35))' }} />
          </div>
        ) : null}
        <div className={photo ? 'uk-container uk-container--wide dr-photo' : 'uk-container uk-container--wide'} style={{ padding: 'var(--uk-section-md) var(--uk-gutter)', color: photo ? '#ffffff' : undefined }}>
          <div className="dr-split" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)', gap: 'clamp(28px, 5vw, 80px)', alignItems: 'end' }}>
            <div style={{ containerType: 'inline-size', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', overflowWrap: 'anywhere', gap: 'clamp(12px, 1.6vw, 20px)', alignContent: 'end' }}>
              {eyebrow ? <p style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13, fontWeight: 700, letterSpacing: '.18em', textTransform: 'uppercase' }}>{eyebrow}</p> : null}
              {heading ? <h2 className="uk-heading" style={{ margin: 0, overflowWrap: 'anywhere', fontSize: fit(heading, 'clamp(48px, 10vw, 168px)'), lineHeight: 0.84, color: 'inherit' }}>{heading}</h2> : null}
              {words ? <p style={{ maxWidth: 480, margin: 0, fontSize: 'clamp(16px, 1.3vw, 18px)', lineHeight: 1.5, opacity: 0.88 }}>{words}</p> : null}
            </div>
            <div style={{ display: 'grid', gap: 'clamp(14px, 1.8vw, 22px)', alignContent: 'end' }}>
              {status ? (
                <p className={state === 'live' ? 'dr-live' : undefined} style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13, fontWeight: 700, letterSpacing: '.18em', textTransform: 'uppercase' }}>{status}</p>
              ) : null}
              {state === 'soon' ? (
                <>
                  {t('drop.countdown') ? <p className="uk-visually-hidden">{t('drop.countdown', { days, hours, minutes })}</p> : null}
                  <ul className="dr-digits" aria-hidden="true">
                    {digit(days, t('drop.days', { count: days }))}
                    {digit(hours, t('drop.hours', { count: hours }))}
                    {digit(minutes, t('drop.minutes', { count: minutes }))}
                  </ul>
                </>
              ) : null}
              {at !== null && state === 'soon' && t('drop.on') ? (
                <p style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13, letterSpacing: '.06em', textTransform: 'uppercase' }}>
                  <time dateTime={new Date(at).toISOString()}>{t('drop.on', { date: fullDate(at, site?.locale, zone) })}</time>
                </p>
              ) : null}
              {takesSignups ? (
                <div>
                  <Notice notice={site?.notice} messages={{ subscribed: t('newsletter.subscribed'), subscribe_failed: t('newsletter.failed') }} />
                  <form method="post" action="/newsletter" className="dr-form">
                    <NewsletterFields site={site} anchor={anchor} />
                    <Field label={t('newsletter.email')} name="email" type="email" required autocomplete="email" />
                    <button className="uk-button uk-button--primary" type="submit">{t('drop.notify')}</button>
                  </form>
                </div>
              ) : null}
              {(state === 'live' || state === 'gone') && p.link_label && to.link ? (
                <p style={{ margin: 0 }}><a className="uk-button uk-button--primary" href={to.link}>{p.link_label}</a></p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {showProducts ? (
        <div
          className="uk-container uk-container--wide"
          style={{
            padding: '0 var(--uk-gutter) var(--uk-section-md)', '--uk-color-heading': turned ? 'var(--dr-ink)' : undefined, '--uk-color-ink': turned ? 'var(--dr-ink)' : undefined,
            '--uk-color-bg': turned ? 'var(--dr-paper)' : undefined, '--uk-color-tile': turned ? 'color-mix(in srgb, var(--dr-ink) 10%, var(--dr-paper))' : undefined,
            '--uk-color-accent': black ? 'var(--uk-color-highlight)' : acid ? '#0b0b0b' : undefined, '--uk-color-on-accent': black ? '#0b0b0b' : acid ? 'var(--uk-color-highlight)' : undefined,
            '--uk-color-outline': turned ? 'var(--dr-ink)' : undefined, '--uk-color-sale': turned ? 'var(--dr-ink)' : undefined,
            '--uk-color-text-muted': turned ? 'color-mix(in srgb, var(--dr-ink) 76%, transparent)' : undefined,
          }}
        >
          <ul className="dr-grid" style={{ '--dr-cols': String(cols) }}>
            {items.map((x) => {
              const sold = !!x.price && !x.available;
              return (
                <li key={x.id}>
                  <article className="dr-card">
                    <span className="uk-media" style={{ aspectRatio: '4 / 5', borderRadius: 0, background: 'var(--uk-color-tile)' }}>
                      {x.image ? <span className="uk-media" style={{ position: 'absolute', inset: 0, borderRadius: 0, filter: blur ? 'blur(14px) grayscale(1)' : sold ? 'grayscale(1)' : undefined, opacity: sold ? 0.55 : 1, transform: blur ? 'scale(1.12)' : undefined }}><Image image={x.image} alt="" sizes="(max-width: 600px) 50vw, 25vw" /></span> : <Icon name="bag" size={40} />}
                      {state === 'soon' && t('drop.coming_soon') ? (
                        <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, padding: '5px 8px 4px', background: 'var(--uk-color-highlight)', color: '#0b0b0b', fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }}>{t('drop.coming_soon')}</span>
                      ) : sold && t('product.sold_out') ? (
                        <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, padding: '5px 8px 4px', background: 'var(--dr-ink)', color: 'var(--dr-paper)', fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }}>{t('product.sold_out')}</span>
                      ) : null}
                    </span>
                    <a className="dr-name" href={x.url} style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 'clamp(15px, 1.25vw, 18px)', fontWeight: 600, lineHeight: 1.15, letterSpacing: '.02em', textTransform: 'uppercase' }}>{x.name}</a>
                    <p style={{ margin: 0, fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 13 }}>
                      <Price price={x.price} compare={x.compare_at} labels={{ was: t('product.was'), now: t('product.now') }} />
                      {sold && t('product.sold_out') ? <span className="uk-visually-hidden">{` ${t('product.sold_out')}`}</span> : null}
                    </p>
                    <CardRating rating={x.rating} label={(average, count) => t('product.rated', { average, count })} />
                    {state === 'live' && !sold ? (
                      <div className="dr-buy">
                        {quickAddable(x) ? <QuickAdd product={x} labels={{ add: t('product.quick_add'), choose: t('product.choose') }} full variant="primary" /> : (
                          <a className="uk-button uk-button--secondary uk-button--full uk-sell-add" href={x.url}>{t('product.choose')}<span className="uk-visually-hidden">{`, ${x.name}`}</span></a>
                        )}
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
