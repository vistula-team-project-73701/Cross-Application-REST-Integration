import { css, html, script, settings } from './assets.js';

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const problem = (detail, status = 400) => json({ status, detail }, status);
const columns = 'id, name, description, price_cents / 100.0 AS price, quantity';

function input(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Expected a product object.');
  const { name, description = '', price, quantity } = data;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 150) throw Error('Enter a name of 1 to 150 characters.');
  if (typeof description !== 'string' || description.length > 2000) throw Error('Description exceeds 2000 characters.');
  if (!['string', 'number'].includes(typeof price) || !/^\d{1,7}(\.\d{1,2})?$/.test(String(price)) || Number(price) > 9999999) throw Error('Enter a price with up to two decimal places.');
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1000000) throw Error('Enter a whole quantity from 0 to 1000000.');
  return [name.trim(), description.trim(), Math.round(Number(price) * 100), quantity];
}

async function external() {
  try {
    const response = await fetch(settings.partnerUrl + '/api/products', {
      headers: { Accept: 'application/json', 'User-Agent': 'CampusSupply/1.0' }, redirect: 'error', signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) throw Error('Supplier HTTP ' + response.status);
    let body = '', bytes = 0;
    const decoder = new TextDecoder();
    const reader = response.body.getReader();
    while (true) {
      const {done, value: chunk} = await reader.read();
      if (done) break;
      bytes += chunk.length;
      if (bytes > 1048576) throw Error('Supplier response exceeded the size limit');
      body += decoder.decode(chunk, { stream: true });
    }
    const products = JSON.parse(body + decoder.decode());
    if (!Array.isArray(products)) throw Error('Expected an array');
    for (const product of products) {
      if (!Number.isSafeInteger(product?.id) || product.id < 1) throw Error('Invalid supplier ID');
      input(product);
    }
    return json({ source: settings.partnerName, available: true, products, message: 'Supplier catalogue is up to date.' });
  } catch (error) {
    console.warn('Supplier request failed:', error.message);
    return json({ source: settings.partnerName, available: false, products: [], reason: /^Supplier HTTP /.test(error.message) ? error.message : (error.name === 'TimeoutError' ? 'Supplier timeout' : 'Invalid or unavailable supplier response: ' + error.message.slice(0, 100)), message: 'Supplier temporarily unavailable. Local products remain available.' });
  }
}

async function handle(request, db) {
  const { pathname, searchParams } = new URL(request.url);
  const method = request.method;
  if (method === 'GET') {
    if (pathname === '/') return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    if (pathname === '/static/style.css') return new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
    if (pathname === '/static/app.js') return new Response(script, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
    if (pathname === '/api/info') return json({ studentId: settings.id, applicationName: settings.name, version: '1.0.0' });
    if (pathname === '/api/external-products') return external();
    if (pathname === '/health') {
      await db.prepare('SELECT id FROM products LIMIT 1').first();
      return json({ status: 'ok' });
    }
  }
  const match = /^\/api\/products(?:\/(\d+))?$/.exec(pathname);
  if (!match) return problem('Route not found.', 404);
  const id = match[1] ? Number(match[1]) : null;
  if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return problem('Product not found.', 404);
  if (method === 'GET') {
    if (id !== null) {
      const product = await db.prepare('SELECT ' + columns + ' FROM products WHERE id = ?').bind(id).first();
      return product ? json(product) : problem('Product not found.', 404);
    }
    const query = searchParams.get('name') ?? '';
    const data = await db.prepare('SELECT ' + columns + ' FROM products WHERE instr(lower(name), lower(?)) > 0 ORDER BY id').bind(query.trim()).all();
    return json(data.results);
  }
  if (method === 'DELETE' && id !== null) {
    const result = await db.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
    return result.meta.changes ? new Response(null, { status: 204 }) : problem('Product not found.', 404);
  }
  if ((method === 'POST' && id === null) || (method === 'PUT' && id !== null)) {
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return problem('Send an application/json body.', 415);
    let values;
    try { values = input(await request.json()); } catch (error) { return problem(error.message); }
    if (id === null) {
      const product = await db.prepare('INSERT INTO products(name, description, price_cents, quantity) VALUES (?, ?, ?, ?) RETURNING ' + columns).bind(...values).first();
      return json(product, 201, { Location: '/api/products/' + product.id });
    }
    const product = await db.prepare('UPDATE products SET name = ?, description = ?, price_cents = ?, quantity = ? WHERE id = ? RETURNING ' + columns).bind(...values, id).first();
    return product ? json(product) : problem('Product not found.', 404);
  }
  return problem('Method not allowed.', 405);
}

export default {
  async fetch(request, env) {
    try { return await handle(request, env.DB); }
    catch (error) { console.error(error); return problem('Request could not be completed.', 500); }
  },
};
