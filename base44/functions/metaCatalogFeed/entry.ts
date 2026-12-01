// Meta catalog feed (read-only).
//
// Base44 calls this with { cursor, limit, app_url, currency_code } and pushes
// the products it returns into the app's Meta catalog. This function never
// calls Meta and holds no Meta credentials: it only reads this app's own menu.
//
// Products come from MenuItem. Items that cannot be listed — hidden from the
// site, sold out, unpriced (water, sauces), or with no real photo — are left
// out rather than sent broken, because Meta rejects a product without a
// loadable https image.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Same slug rule the site's /product/:slug route resolves, so a catalog link
// opens the product page a customer can order from.
function slugifyName(name: string): string {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function imageLink(item: any): string {
  const url = String(item?.image_url_opt || item?.image_url || '');
  return url.startsWith('https://') ? url : '';
}

export default async function (req: Request): Promise<Response> {
  try {
    const body = await req.json().catch(() => ({} as any));
    const { cursor = null, limit, app_url, currency_code } = body || {};

    if (!app_url) return Response.json({ error: 'app_url is required' }, { status: 400 });

    const pageSize = Math.min(Math.max(Number(limit) || 500, 1), 500);
    const baseUrl = String(app_url).replace(/\/+$/, '');
    const currency = currency_code || 'USD';

    const base44 = createClientFromRequest(req);

    let nextCursor: string | null = cursor || null;
    let items: any[] = [];

    // A whole page can be items that cannot be listed (hidden, sold out, no
    // photo), so walk on until a page yields products. Capped so one call can
    // never spin through the catalog.
    for (let hop = 0; hop < 5; hop += 1) {
      const page = await base44.asServiceRole.entities.MenuItem.list({ cursor: nextCursor, limit: pageSize });
      const rows = page?.items || [];
      nextCursor = page?.next_cursor || null;

      items = rows
        .filter((item: any) => {
          if (!item || item.is_hidden) return false;
          if (item.is_available === false) return false;
          if (!(Number(item.price) > 0)) return false;
          return Boolean(imageLink(item));
        })
        .map((item: any) => ({
          id: item.id,
          title: String(item.name || '').slice(0, 200),
          description: String(item.description || item.name || '').slice(0, 9999),
          availability: 'in stock',
          condition: 'new',
          price: Number(item.price),
          link: `${baseUrl}/product/${slugifyName(item.name) || item.id}`,
          image_link: imageLink(item),
          brand: 'Flavor Isle',
          currency,
          product_type: `Food > ${item.display_category || item.square_category || item.category || 'Menu'}`,
        }));

      if (items.length > 0 || !nextCursor) break;
    }

    return Response.json({ items, next_cursor: nextCursor, watch_entities: ['MenuItem'] });
  } catch (error: any) {
    console.error('metaCatalogFeed failed:', error?.message);
    return Response.json({ error: error?.message || 'Feed failed' }, { status: 500 });
  }
}