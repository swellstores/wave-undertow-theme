import type { ImageData, PageData } from 'ui-kit';
import { Icon, Image, RichText } from 'ui-kit';
import type { Translate } from 'ui-kit';

// A product section's block: the merchant's size guide in a fold: their own table (column headings and rows), a
// measuring photo and note, and a content page's text. None of it is made up, so nothing until the merchant adds one.
export const schema = {
  label: 'Size guide',
  icon: 'list',
  fields: [
    { id: 'size_title', type: 'text', label: 'Columns after the size', help: 'Separate names with commas.', default: 'Chest, Length, Sleeve' },
    {
      id: 'size_rows', type: 'list', label: 'Rows', max: 12,
      item: [
        { id: 'size', type: 'text', label: 'Size' },
        { id: 'a', type: 'text', label: 'Column 1' },
        { id: 'b', type: 'text', label: 'Column 2' },
        { id: 'c', type: 'text', label: 'Column 3' },
        { id: 'd', type: 'text', label: 'Column 4' },
      ],
      default: [],
    },
    { id: 'size_note', type: 'text', label: 'Note', help: 'For example, units, fit, or the model\'s size.' },
    { id: 'size_image', type: 'image', label: 'Measuring photo' },
    { id: 'size_page', type: 'content_page', label: 'A page\'s text' },
  ],
} as const;

type Row = { size?: string; a?: string; b?: string; c?: string; d?: string };
type Props = { t: Translate; size_title?: string; size_rows?: Row[]; size_note?: string; size_image?: ImageData | null; size_page?: PageData | null };

export default function SizeGuide(p: Props) {
  const { t } = p;
  const cols = (p.size_title ?? '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 4);
  const rows = (p.size_rows ?? []).filter((r) => r && r.size);
  const page = p.size_page && typeof p.size_page === 'object' ? p.size_page : null;
  const sizeImage = p.size_image && typeof p.size_image === 'object' && p.size_image.url ? p.size_image : null;
  const guide = rows.length > 0 || !!sizeImage || !!p.size_note || !!page?.content?.length;
  if (!guide || !t('size_guide.title')) return null;
  return (
    <details className="ps-panel ps-guide" style={{ borderBottom: '2px solid var(--uk-color-heading)' }}>
      <summary>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Icon name="ruler" size={18} />{t('size_guide.title')}</span>
        <Icon name="chevron" size={18} />
      </summary>
      <div style={{ display: 'grid', gap: 14 }}>
        {rows.length ? (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('size_guide.size')}</th>
                  {cols.map((c, i) => <th key={i} scope="col">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <th scope="row">{r.size}</th>
                    {cols.map((_, j) => <td key={j}>{[r.a, r.b, r.c, r.d][j] ?? ''}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {p.size_note ? <p style={{ margin: 0, fontSize: 'var(--uk-text-sm)' }}>{p.size_note}</p> : null}
        {sizeImage ? <div className="uk-media" style={{ borderRadius: 0, background: 'transparent' }}><Image image={sizeImage} sizes="420px" /></div> : null}
        {page?.content?.length ? <div style={{ fontSize: 'var(--uk-text-sm)' }}><RichText value={page.content} /></div> : null}
      </div>
    </details>
  );
}
