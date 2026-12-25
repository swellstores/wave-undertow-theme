import { useId } from 'react';
import type { ImageData, MenuData, MenuItem, SiteInfo, Translate } from 'ui-kit';
import { CartLink, Icon, Image, Notice, safeUrl, SearchBox, sectionColours } from 'ui-kit';

// The header: the logo (the theme settings' image, else the store's name in the display face), the store's menu (Swell's
// menu editor) in small capitals, and search, account and cart. A top item with children opens a full-width panel
// (its children as columns, their own children as links, "Shop all" and, when this section has one for that item, a
// photo tile); panels, the phone menu and search are <details> sharing one name, so one opens at a time, by keyboard too,
// without scripts (uk-nav-dropdown: the site's script closes them on Escape and on a tap outside). Search
// opens a panel with the store's search box (suggestions as the shopper types). On phones, or when the menu is too wide
// for the row, the menu sits behind a menu button as large stacked links.
// over_hero: on the home page only, the header lies over the first section (a video or photo hero) with no background
// and light words (the light logo when one is set), and scrolls away with it; it stays below the ticker. Elsewhere it
// stays at the top of the window as the page scrolls, unless the theme setting sticky_header is off (site.theme_settings).
// A sticking header carries uk-header-sticky (ui-kit's --uk-header-sticky and the anchors' scroll padding follow it), and
// the platform's wrapper of this section is what sticks (a header's own position: sticky can't leave it), as the core
// header does; the skip link's target inside it scrolls the page to the top instead of sticking with it.
// #main-content, after the header and before a failed action's notice, is where the platform's skip link goes.
export const schema = {
  label: 'Header',
  fields: [
    { id: 'menu', type: 'menu', label: 'Menu', default: 'main_menu' },
    { id: 'layout', type: 'select', label: 'Logo', options: ['left', 'center'], default: 'left' },
    { id: 'over_hero', type: 'select', label: 'Over the home page\'s first section', options: ['yes', 'no'], default: 'yes' },
    { id: 'logo_light', type: 'image', label: 'Light logo', help: 'Shown over the hero.' },
    {
      id: 'promos', type: 'list', label: 'Photo tiles in menu panels', max: 6,
      item: [
        { id: 'item', type: 'text', label: 'Under the menu item named' },
        { id: 'image', type: 'image', label: 'Photo' },
        { id: 'heading', type: 'text', label: 'Heading' },
        { id: 'link_href', type: 'url', label: 'Link' },
      ],
      default: [],
    },
    { id: 'background_colour', type: 'color', label: 'Background color' },
    { id: 'text_colour', type: 'color', label: 'Text color' },
  ],
} as const;

type Promo = { item?: string; image?: ImageData | null; heading?: string; link_href?: string };
type Props = {
  t: Translate; site?: SiteInfo; menu?: MenuData | null; layout?: string; over_hero?: string; logo_light?: ImageData | null; promos?: Promo[];
  background_colour?: string; text_colour?: string;
};

const named = (i: MenuItem | null | undefined): i is MenuItem => !!i && typeof i.name === 'string' && i.name !== '';
const kids = (i: MenuItem) => (Array.isArray(i.items) ? i.items.filter(named) : []);
const same = (a?: string, b?: string) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

export const styles = `
& .sh-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: clamp(12px, 2.4vw, 40px); min-height: 72px; }
& .sh-center .sh-row { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
& .sh-center .sh-logo { order: 2; justify-self: center; }
& .sh-center .sh-nav { order: 1; }
& .sh-center .sh-tools { order: 3; }
& .sh-logo { display: block; max-width: min(340px, 30vw); color: inherit; text-decoration: none; font-family: var(--uk-font-heading); font-size: clamp(18px, 2.4vw, 30px); font-weight: 700; line-height: 1; letter-spacing: .01em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
& .sh-nav > ul { display: flex; flex-wrap: wrap; align-items: center; gap: 4px clamp(14px, 1.8vw, 28px); margin: 0; padding: 0; list-style: none; }
& .sh-link { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; color: inherit; text-decoration: none; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; cursor: pointer; list-style: none; background-image: linear-gradient(currentColor, currentColor); background-size: 0 2px; background-position: calc(50% - 50% * var(--uk-dir, 1)) calc(100% - 10px); background-repeat: no-repeat; }
& .sh-link::-webkit-details-marker { display: none; }
& .sh-link:hover, & .sh-link[aria-current="page"], & .sh-active > .sh-link, & details[open] > .sh-link { background-size: 100% 2px; }
& .sh-drop { position: static; }
& .sh-drop[open] > summary .uk-icon { transform: rotate(180deg); }
& .sh-panel { position: absolute; left: 0; right: 0; top: 100%; z-index: 40; max-height: min(78vh, 680px); overflow-y: auto; background: var(--uk-color-bg); color: var(--uk-color-heading); border-top: 2px solid var(--uk-color-heading); border-bottom: 2px solid var(--uk-color-heading); }
& .sh-panel a:not(.uk-button) { color: inherit; text-decoration: none; }
& .sh-panel a:not(.uk-button):hover { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
& .sh-tools { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
& .sh-icon { display: inline-grid; place-items: center; width: 44px; height: 44px; color: inherit; cursor: pointer; list-style: none; }
& .sh-icon::-webkit-details-marker { display: none; }
& .sh-icon:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
& .sh .uk-cart-link { min-height: 44px; padding: 0 12px; border-color: currentColor; color: inherit; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
& .sh .uk-cart-link [data-site-slot]:not([hidden]) { background: var(--uk-color-highlight); color: var(--sh-on-acid); }
& .sh-burger, & .sh-search { position: static; }
& .sh-burger > summary .uk-icon, & .sh-search > summary .uk-icon { transform: none !important; }
& .sh-burger > .sh-icon { display: none; }
& .sh-burger-panel { position: absolute; left: 0; right: 0; top: 100%; z-index: 40; max-height: calc(100svh - 110px); overflow-y: auto; padding: 8px var(--uk-gutter) 28px; background: var(--uk-color-bg); color: var(--uk-color-heading); border-bottom: 2px solid var(--uk-color-heading); }
& .sh-burger-panel ul { margin: 0; padding: 0; list-style: none; }
& .sh-big { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 0; border-bottom: 1px solid var(--uk-color-line); color: inherit; text-decoration: none; font-family: var(--uk-font-heading); font-size: clamp(28px, 8vw, 40px); font-weight: 700; line-height: 1; text-transform: uppercase; list-style: none; cursor: pointer; }
& .sh-big::-webkit-details-marker { display: none; }
& details[open] > .sh-big .uk-icon { transform: rotate(180deg); }
& .sh-sub a { display: block; padding: 10px 0; color: inherit; text-decoration: none; font-family: var(--uk-font-accent, var(--uk-font-body)); font-size: 13px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
& .sh-search-panel { position: absolute; left: 0; right: 0; top: 100%; z-index: 40; padding: 20px 0 28px; background: var(--uk-color-bg); color: var(--uk-color-heading); border-bottom: 2px solid var(--uk-color-heading); }
& .sh-search-panel form { margin-top: 0 !important; box-shadow: inset 0 0 0 2px var(--uk-color-heading) !important; }
& .sh-search[open] > .sh-icon { background: var(--uk-color-highlight); color: var(--sh-on-acid); }
& .sh-burger[open] > .sh-icon { background: var(--uk-color-highlight); color: var(--sh-on-acid); }
@media (prefers-reduced-motion: no-preference) {
  & .sh-link { transition: background-size .2s ease; }
  & .sh-panel, & .sh-burger-panel, & .sh-search-panel { animation: sh-open .18s ease-out both; }
}
@keyframes sh-open { from { opacity: 0; transform: translateY(-6px); } }
@media (max-width: 989px) {
  & .sh-nav { display: none; }
  & .sh-burger > .sh-icon { display: inline-grid; }
  & .sh-row, & .sh-center .sh-row { grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px; min-height: 60px; }
  & .sh-row .sh-logo { order: 2; justify-self: center; max-width: 100%; }
  & .sh-row .sh-lead { order: 1; display: flex; min-width: 88px; }
  & .sh-row .sh-tools { order: 3; min-width: 88px; }
  & .sh-account { display: none; }
  & .sh .uk-cart-link { padding: 0 10px; }
}
@media (min-width: 990px) {
  & .sh-lead { display: none; }
  & .sh-fold .sh-nav { display: none; }
  & .sh-fold .sh-lead { display: flex; }
  & .sh-fold .sh-burger > .sh-icon { display: inline-grid; }
}
&:has(.uk-header-sticky) { position: sticky; top: 0; z-index: 50; }
&:has(.uk-header-sticky) [id="main-content"] { scroll-margin-top: 999999px; }
`;

export default function SiteHeader({ t, site, menu, layout = 'left', over_hero = 'yes', logo_light, promos = [], ...colours }: Props) {
  const group = useId().replace(/[^\w-]/g, '');
  const name = site?.store.name ?? '';
  const over = over_hero === 'yes' && site?.page.kind === 'home';
  // the theme setting: the header stays in view (sticky) unless turned off; relative keeps its panels above the page
  const sticky = site?.theme_settings?.sticky_header !== false;
  const brandLogo = site?.brand.logo ?? null;
  const light = over && logo_light && typeof logo_light === 'object' && logo_light.url ? logo_light : null;
  const logo = light ?? brandLogo;
  const width = site?.brand.logo_width ?? null;
  const items = menu && Array.isArray(menu.items) ? menu.items.filter(named) : [];
  const account = site?.store.accounts !== 'disabled';
  const notice = site?.notice;
  const failed = !!t('errors.try_again') && (notice?.code === 'invalid' || notice?.code === 'unavailable');
  const searchLabel = t('search.search') || 'Search';
  // a generous width estimate of the menu row: 12.5 px capitals with tracking (about 10.4 px a character), the gaps
  // and a dropdown's chevron; past what fits beside the logo and the tools, the menu folds behind the button
  const navWidth = items.reduce((w, i) => w + i.name.length * 10.4 + 28 + (kids(i).length ? 22 : 0), 0);
  const fold = navWidth > 760;
  const to = { home: '/' };
  // "Shop all Jackets"; "Shop all" for an item whose name the words already say (Shop)
  const every = t('nav.shop_all', { name: '' }).trim();
  const shopAll = (item: { name: string }) => (` ${every} `.toLowerCase().includes(` ${item.name.toLowerCase()} `) ? every : t('nav.shop_all', { name: item.name }));
  const logoMark = logo ? (
    <img
      src={logo.url} alt={logo.alt || name || t('navigation.home') || 'Home'} width={logo.width} height={logo.height}
      style={{ display: 'block', width: width ? `min(${width}px, 100%)` : 'auto', height: width ? 'auto' : 36, maxHeight: 'min(56px, 12vw)', objectFit: 'contain', objectPosition: layout === 'center' ? 'center' : 'calc(50% - 50% * var(--uk-dir, 1)) center' }}
    />
  ) : name;
  return (
    <>
      <header
        className={['sh', layout === 'center' ? 'sh-center' : '', fold ? 'sh-fold' : '', sticky && !over ? 'uk-header-sticky' : ''].filter(Boolean).join(' ')}
        style={{
          position: over ? 'absolute' : sticky ? 'sticky' : 'relative', top: over ? 'auto' : 0, left: over ? 0 : undefined, right: over ? 0 : undefined, zIndex: 50,
          background: over ? 'transparent' : 'var(--uk-color-bg)', color: over ? '#ffffff' : 'var(--uk-color-heading)',
          borderBottom: over ? '2px solid rgba(255,255,255,.28)' : '2px solid var(--uk-color-heading)', '--sh-on-acid': '#0b0b0b',
          ...sectionColours(colours),
        }}
      >
        <div className="uk-container uk-container--wide">
          <div className="sh-row">
            <a className="sh-logo" href={to.home}>{logoMark}</a>
            <div className="sh-lead" style={{ alignItems: 'center' }}>
              {items.length ? (
                <details className="uk-nav-dropdown sh-burger" name={group}>
                  <summary className="sh-icon"><Icon name="menu" size={22} /><span className="uk-visually-hidden">{t('navigation.menu') || menu?.name || 'Menu'}</span></summary>
                  <nav className="sh-burger-panel" aria-label={t('navigation.menu') || menu?.name || undefined}>
                    <ul>
                      {items.map((item, i) => {
                        const children = kids(item);
                        const href = { to: safeUrl(item.url ?? undefined) };
                        return (
                          <li key={i}>
                            {children.length ? (
                              <details>
                                <summary className="sh-big">{item.name}<Icon name="chevron" size={22} /></summary>
                                <ul className="sh-sub" style={{ padding: '6px 0 12px' }}>
                                  {href.to && t('nav.shop_all') ? <li><a href={href.to}>{shopAll(item)}</a></li> : null}
                                  {children.map((c, j) => {
                                    const link = { to: safeUrl(c.url ?? undefined) };
                                    return <li key={j}>{link.to ? <a href={link.to} aria-current={c.current ? 'page' : undefined}>{c.name}</a> : <span>{c.name}</span>}</li>;
                                  })}
                                </ul>
                              </details>
                            ) : href.to ? (
                              <a className="sh-big" href={href.to} aria-current={item.current ? 'page' : undefined}>{item.name}</a>
                            ) : <span className="sh-big">{item.name}</span>}
                          </li>
                        );
                      })}
                    </ul>
                    {account && t('account.title') ? <p className="sh-sub" style={{ margin: '16px 0 0' }}><a href="/account">{t('account.title')}</a></p> : null}
                  </nav>
                </details>
              ) : null}
            </div>
            <nav className="sh-nav" aria-label={t('navigation.menu') || menu?.name || undefined}>
              {items.length ? (
                <ul>
                  {items.map((item, i) => {
                    const children = kids(item);
                    const href = { to: safeUrl(item.url ?? undefined) };
                    const promo = promos.find((x) => x && same(x.item, item.name) && (x.image?.url || x.heading)) ?? null;
                    const tile = { to: promo ? safeUrl(promo.link_href) : undefined };
                    if (!children.length) {
                      return (
                        <li key={i} className={item.active ? 'sh-active' : undefined}>
                          {href.to ? <a className="sh-link" href={href.to} aria-current={item.current ? 'page' : undefined}>{item.name}</a> : <span className="sh-link">{item.name}</span>}
                        </li>
                      );
                    }
                    return (
                      <li key={i} className={item.active ? 'sh-active' : undefined}>
                        <details className="uk-nav-dropdown sh-drop" name={group}>
                          <summary className="sh-link">{item.name}<Icon name="chevron" size={14} /></summary>
                          <div className="sh-panel">
                            <div className="uk-container uk-container--wide" style={{ display: 'flex', flexWrap: 'wrap', gap: 'clamp(24px, 4vw, 64px)', padding: '28px var(--uk-gutter) 36px' }}>
                              <div style={{ flex: '999 1 480px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '24px 40px', alignContent: 'start' }}>
                                {children.map((c, j) => {
                                  const link = { to: safeUrl(c.url ?? undefined) };
                                  const grand = kids(c);
                                  return (
                                    <div key={j} style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
                                      {link.to ? (
                                        <a href={link.to} aria-current={c.current ? 'page' : undefined} style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 24, fontWeight: 700, lineHeight: 1, textTransform: 'uppercase' }}>{c.name}</a>
                                      ) : <span style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 24, fontWeight: 700, lineHeight: 1, textTransform: 'uppercase' }}>{c.name}</span>}
                                      {grand.length ? (
                                        <ul style={{ display: 'grid', gap: 8, margin: 0, padding: 0, listStyle: 'none' }}>
                                          {grand.map((g, k) => {
                                            const gl = { to: safeUrl(g.url ?? undefined) };
                                            return <li key={k} style={{ fontFamily: 'var(--uk-font-accent, var(--uk-font-body))', fontSize: 12, letterSpacing: '.1em', textTransform: 'uppercase' }}>{gl.to ? <a href={gl.to} aria-current={g.current ? 'page' : undefined}>{g.name}</a> : g.name}</li>;
                                          })}
                                        </ul>
                                      ) : null}
                                    </div>
                                  );
                                })}
                                {href.to && t('nav.shop_all') ? (
                                  <p style={{ gridColumn: '1 / -1', margin: 0 }}>
                                    <a className="uk-button uk-button--primary" href={href.to}>{shopAll(item)}</a>
                                  </p>
                                ) : null}
                              </div>
                              {promo ? (
                                <a href={tile.to ?? href.to ?? undefined} style={{ flex: '1 1 260px', maxWidth: 380, display: 'grid', gap: 10, alignContent: 'start' }}>
                                  {promo.image?.url ? <span className="uk-media" style={{ aspectRatio: '4 / 5', borderRadius: 0 }}><Image image={promo.image} alt="" sizes="380px" /></span> : null}
                                  {promo.heading ? <span style={{ fontFamily: 'var(--uk-font-heading)', fontSize: 22, fontWeight: 700, lineHeight: 1, textTransform: 'uppercase' }}>{promo.heading}</span> : null}
                                </a>
                              ) : null}
                            </div>
                          </div>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </nav>
            <div className="sh-tools">
              <details className="uk-nav-dropdown sh-search" name={group}>
                <summary className="sh-icon"><Icon name="search" size={21} /><span className="uk-visually-hidden">{searchLabel}</span></summary>
                <div className="sh-search-panel">
                  <div className="uk-container uk-container--wide" style={{ maxWidth: 980 }}>
                    <SearchBox labels={{ field: t('search.field') || searchLabel, button: searchLabel }} />
                  </div>
                </div>
              </details>
              {account ? (
                <a className="sh-icon sh-account" href="/account"><Icon name="user" size={21} /><span className="uk-visually-hidden">{t('account.title') || 'Account'}</span></a>
              ) : null}
              <CartLink label={t('cart.title')} />
            </div>
          </div>
        </div>
      </header>
      <span id="main-content" tabIndex={-1} />
      {failed ? (
        <div className="uk-container uk-container--wide" style={{ paddingTop: 'var(--uk-space-4)' }}>
          <Notice notice={notice} messages={{ invalid: t('errors.try_again'), unavailable: t('errors.try_again') }} />
        </div>
      ) : null}
    </>
  );
}
