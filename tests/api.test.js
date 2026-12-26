// run: npm test   (needs MongoDB running on this computer; uses a throwaway database)
const test = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
process.env.JWT_SECRET = 'test-secret';
process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/';
process.env.DB_NAME = 'muse_test_' + Date.now();
const app = require('../api');
const { Product, Order } = require('../backend/models');

test('register, cart and order', async (t) => {
  const server = app.listen(0);
  t.after(async () => { server.close(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  let cookie = '';
  const call = async (path, method = 'GET', body, headers) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, { method, headers: { 'Content-Type': 'application/json', cookie, ...headers }, body: body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    if (set) { assert.match(set, /HttpOnly/); cookie = set.split(';')[0]; }
    return { status: res.status, data: await res.json() };
  };
  const user = { name: 'Test', email: 'test@example.com', password: 'abcxyz' };
  assert.equal((await call('/auth/register', 'POST', user)).status, 400);
  user.password = 'Abcdef12';
  assert.equal((await call('/auth/register', 'POST', user)).status, 201);
  assert.match((await mongoose.connection.collection('users').findOne()).password, /^\$argon2id\$/);
  assert.equal((await call('/auth/login', 'POST', user)).status, 200);
  const p = await Product.create({ title: 'Tee', brand: 'M', category: 'Polos', price: 100, stock: 5 });
  assert.equal((await call('/products?page=2&limit=1')).data.length, 0);
  await call(`/cart/${p._id}`, 'PUT', { qty: 2, size: 'M' });
  await Order.init();
  const order = () => call('/orders', 'POST', { address: 'House 1, Street 2', payment: 'COD' }, { 'Idempotency-Key': 'abcdefgh-12345678' });
  const [a, b] = [await order(), await order()];
  assert.equal(a.data._id, b.data._id);
  assert.equal(await Order.countDocuments(), 1);
  assert.equal((await Product.findById(p._id)).stock, 3);
  const r = await call(`/products/${p._id}/reviews`, 'POST', { rating: 5, comment: '<script>x</script>Nice' });
  assert.equal(r.data[0].comment, 'xNice');
  let last;
  for (let i = 0; i < 11; i++) last = await call('/auth/login', 'POST', { email: 'a@b.co', password: 'x' });
  assert.equal(last.status, 429);
});
