# Undertow

Undertow is a free storefront theme for **Wave**, the Swell storefront app with a visual editor and an AI agent. It is a loud theme for streetwear, sneaker and merch labels that sell in drops: oversized condensed capitals, black and white with one acid color, video and scrolling marquees carry the brand. The product page stays calm and square, so nothing gets between a shopper and their size.

![Undertow on a desktop screen](assets/preview.png)

- Listing copy (the Swell Theme Store page): [`DESCRIPTION.md`](DESCRIPTION.md)
- The installable theme app: [`app/`](app)

## Using it

1. Install Undertow from the Swell Theme Store. It is free.
2. Customize it in the Wave editor: click any section or line of text to change it, set fonts, colors, spacing and Undertow's own settings in the Theme tab, or ask the AI agent for a change in plain words.
3. Publish when it's ready. Until then every change stays a draft.

Undertow reads the store's own Swell data (products with their sizes, colors, tags and attributes, including a Drop date attribute for drops; categories, menus and store details), so set those up in the Swell dashboard first. Swell can't lock a product until a set time, so the drop countdown is a display: keep drop products inactive until release. Shoppers check out on Swell's hosted checkout.

## What's inside

Undertow changes the store's look and adds drops and lookbooks. Its own sections:

- `ticker`: the thin band over the header: the store-wide announcement and your own messages, scrolling slowly, with a pause switch
- `site_header`: the header: logo, the menu in small capitals with full-width panels (columns of links, Shop all and an optional photo tile), a search panel with suggestions, account and cart; on the home page it lies over the first section
- `video_hero`: the home page opening: a muted, looping MP4 from the store's files, with an upright video for phones and a poster photo, the headline set huge over a shade, buttons and a pause switch
- `marquee`: a band of large words that scrolls sideways: your own words or logos, the store's categories, the announcement or the store's name, outlined or tilted, at your speed and direction, with a pause switch
- `hover_grid`: the product wall: cards with a second photo on hover, a sale badge, a Sold out stamp, badges from product tags, swatches, sizes, Coming soon for a drop ahead and quick add, in a grid of 2 to 5 columns (staggered if you like) or a rail, with an optional feature tile; on collection and search pages, the count, sort, filters, search box and pages
- `drop`: a countdown to a release (set here or read from the products' Drop date attribute), the products as coming-soon cards (shown, blurred or hidden) with a drop alerts sign-up, then for sale once live, then Sold out
- `collection_heading`: a category's opening: the trail, its name set huge, the product count, description and subcategory links, with its photo as a band, beside it or not at all
- `product_showcase`: the product page: photos in a grid, a stack or one large on wide screens and a swipe row on phones, beside a buy box that stays in view (badges, name, drop countdown, price, sizes with sold-out ones struck through, the button, size guide, back-in-stock widget, description and details); on phones a buy bar once the buy box scrolls away
- `lookbook_grid`: a lookbook: your photos in an interlocking mosaic or an even grid, numbered and captioned, with the matching product's name and price as a linked tag
- `shop_the_look`: one big photo with product pins, beside the look's words and its products as a short list with quick add
- `big_statement`: one line of brand voice set as large as the page allows, its marked words on an acid block, outlined or underlined

Its own blocks fill the product page: badges (Coming soon, the sale and Sold out); the drop countdown, with the drop alerts sign-up in place of the buy box before a release; a size guide (your table, note, measuring photo or a content page) in a fold; an installed back-in-stock app's widget when a size is sold out; the description and details panels.

Its own templates are home, product, collection, search, not found and password, plus Drops and Lookbook page layouts; its own Header group holds the ticker and the header, and its own Footer group a black footer with the store's name as a large wordmark and an email sign-up. Its theme settings (`theme/config/settings_content.json`) cover: a sticky header; the product cards (second photo or zoom on hover, sizes as a range or every size and the size option's name, color swatches, badges from product tags, the sale badge as percent off or the word Sale, quick add); drops (the Drop date attribute, its time zone and whether the buy button shows before a release); the quantity box and the phone buy bar; what happens after adding to the cart; Powered by Swell. Its colors, fonts (Oswald, Archivo and JetBrains Mono) and style choices are in `theme/config/settings.json`, and `theme/config/editor.json` lets the header menu go three levels deep.

## How it's built

Undertow is built on Swell's shared theme core, like every Wave theme. The core provides the sections every theme has (header, footer, cart, account, search, blog, policies and the rest) and Store text, and every theme must show a Header and a Footer group on every page; Undertow adds its own sections, templates, settings and design over it. `app/` is the assembled theme, built from the core and the files here; change Undertow's own files and rebuild it, never edit `app/` by hand.

How a section is written, the repository layout and how a theme is assembled are the same for every theme on the core: see the README of [Tide](https://github.com/swellstores/wave-tide-theme), Swell's first free theme.

## License

Undertow is open source under the MIT license (`LICENSE`).
