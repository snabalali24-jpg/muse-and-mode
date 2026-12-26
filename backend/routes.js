const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Product, Cart, Order, Review } = require('./models');
const { hash, verify } = require('@node-rs/argon2');
const { limit, clean, strong, p95 } = require('./security');
const { fail, auth, admin, validId } = require('./middleware');
router.param('id', validId);

const cookie = (value, age) => `token=${value}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${age}${process.env.VERCEL ? '; Secure' : ''}`;
const session = (res, u) => {
  res.setHeader('Set-Cookie', cookie(jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '1d' }), 86400));
  return { user: { name: u.name, email: u.email, role: u.role } };
};
router.post('/auth/register', limit('register', 10), async (req, res) => {
  const name = clean(req.body?.name);
  const email = String(req.body?.email || '').toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) throw fail(400, 'Enter a name and a valid email');
  if (!strong(password)) throw fail(400, 'Password needs 8+ characters with a capital letter, a small letter and a number');
  if (await User.findOne({ email })) throw fail(409, 'Email already registered');
  const user = await User.create({ name, email, password: await hash(password) }); // hash() uses Argon2id by default
  res.status(201).json(session(res, user));
});
router.post('/auth/login', limit('login', 10), async (req, res) => {
  const password = String(req.body?.password || '');
  const user = await User.findOne({ email: String(req.body?.email || '').toLowerCase() });
  const old = user?.password.startsWith('$2'); // older bcrypt account
  if (!user || password.length > 128 || !(old ? await bcrypt.compare(password, user.password) : await verify(user.password, password)))
    throw fail(401, 'Wrong email or password');
  if (old) await User.updateOne({ _id: user._id }, { password: await hash(password) });
  res.json(session(res, user));
});
router.post('/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', cookie('', 0));
  res.json({ message: 'Logged out' });
});

router.get('/metrics', auth, admin, async (req, res) => res.json(await p95()));

// products: everyone can view and search, only admin can change
router.get('/products', async (req, res) => {
  const { search, category } = req.query;
  const query = {};
  if (search) query.title = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (category) query.category = String(category);
  const page = Math.max(parseInt(req.query.page) || 0, 0);
  const size = page ? Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 48) : 200;
  res.json(await Product.find(query).sort('-createdAt _id').skip(page ? (page - 1) * size : 0).limit(size));
});
router.get('/products/:id', async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) throw fail(404, 'Product not found');
  res.json(p);
});
router.get('/categories', async (req, res) => res.json(await Product.distinct('category')));
router.post('/products', auth, admin, async (req, res) => res.status(201).json(await Product.create(req.body)));
router.put('/products/:id', auth, admin, async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!p) throw fail(404, 'Product not found');
  res.json(p);
});
router.delete('/products/:id', auth, admin, async (req, res) => {
  if (!(await Product.findByIdAndDelete(req.params.id))) throw fail(404, 'Product not found');
  res.json({ message: 'Deleted' });
});

// reviews: everyone can read, logged in users can write one per item
const listReviews = (product) => Review.find({ product }).select('name rating comment createdAt').sort('-createdAt');
router.get('/products/:id/reviews', async (req, res) => res.json(await listReviews(req.params.id)));
router.post('/products/:id/reviews', auth, limit('review', 10), async (req, res) => {
  const rating = Number(req.body?.rating);
  const comment = clean(req.body?.comment);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw fail(400, 'Choose 1 to 5 stars');
  if (comment.length < 3 || comment.length > 500) throw fail(400, 'Write a review of 3 to 500 characters');
  if (!(await Product.exists({ _id: req.params.id }))) throw fail(404, 'Product not found');
  const user = await User.findById(req.user.id);
  if (!user) throw fail(401, 'Please log in');
  await Review.findOneAndUpdate({ product: req.params.id, user: user._id }, { name: user.name, rating, comment }, { upsert: true });
  res.status(201).json(await listReviews(req.params.id));
});

// cart
const getCart = async (userId) => {
  const cart = await Cart.findOneAndUpdate({ user: userId }, {}, { upsert: true, new: true }).populate('items.product');
  return cart.items.filter((i) => i.product);
};
router.get('/cart', auth, async (req, res) => res.json(await getCart(req.user.id)));
router.put('/cart/:id', auth, async (req, res) => {
  const qty = Number(req.body?.qty);
  const size = String(req.body?.size || '');
  if (!Number.isInteger(qty) || qty < 0) throw fail(400, 'Quantity must be 0 or more');
  if (qty && !['S', 'M', 'L', 'XL'].includes(size)) throw fail(400, 'Please choose a size');
  const product = await Product.findById(req.params.id);
  if (!product) throw fail(404, 'Product not found');
  await getCart(req.user.id);
  const cart = await Cart.findOne({ user: req.user.id });
  const sameProduct = (i) => String(i.product) === req.params.id;
  const index = cart.items.findIndex((i) => sameProduct(i) && (i.size || '') === size);
  const otherSizes = cart.items.reduce((n, i, k) => (sameProduct(i) && k !== index ? n + i.qty : n), 0);
  if (qty && qty + otherSizes > product.stock) throw fail(409, `Only ${product.stock} in stock`);
  if (!qty) { if (index >= 0) cart.items.splice(index, 1); }
  else if (index >= 0) cart.items[index].qty = qty;
  else cart.items.push({ product: product._id, size, qty });
  await cart.save();
  res.json(await getCart(req.user.id));
});

// orders
const restock = (items) => Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
router.post('/orders', auth, limit('order', 20), async (req, res) => {
  const idempotencyKey = String(req.get('Idempotency-Key') || '');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(idempotencyKey)) throw fail(400, 'Please refresh the page and try again');
  const same = { user: req.user.id, idempotencyKey };
  const earlier = await Order.findOne(same);
  if (earlier) return res.json(earlier);
  const address = clean(req.body?.address).slice(0, 300);
  if (address.length < 10) throw fail(400, 'Enter a full delivery address');
  const payment = req.body?.payment;
  const transactionId = payment === 'Advance' ? String(req.body?.transactionId || '').trim() : '';
  if (!['COD', 'Advance'].includes(payment)) throw fail(400, 'Choose a payment method');
  if (payment === 'Advance' && !/^[A-Za-z0-9-]{6,30}$/.test(transactionId)) throw fail(400, 'Enter a valid transaction ID (6 to 30 letters or numbers)');
  const items = await getCart(req.user.id);
  if (!items.length) throw fail(400, 'Your cart is empty');
  const taken = [];
  try {
    if (items.some((i) => !i.size)) throw fail(400, 'Remove items without a size and add them again');
    for (const { product, size, qty } of items) {
      const ok = await Product.findOneAndUpdate({ _id: product._id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (!ok) throw fail(409, `Not enough stock for ${product.title}`);
      taken.push({ product: product._id, title: product.title, size, price: product.price, qty });
    }
    const total = taken.reduce((sum, i) => sum + i.price * i.qty, 0);
    const order = await Order.create({ user: req.user.id, items: taken, total, address, payment, transactionId, idempotencyKey });
    await Cart.updateOne({ user: req.user.id }, { items: [] });
    res.status(201).json(order);
  } catch (e) {
    await restock(taken);
    const done = e.code === 11000 && (await Order.findOne(same));
    if (done) return res.json(done);
    throw e;
  }
});
router.get('/orders', auth, async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
  res.json(await Order.find(filter).populate('user', 'name email').sort('-createdAt'));
});
router.put('/orders/:id', auth, admin, async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw fail(404, 'Order not found');
  if (order.status === 'Cancelled') throw fail(409, 'Cancelled orders cannot be changed');
  const { status, paymentStatus } = req.body || {};
  if (status) order.status = status;
  if (paymentStatus) order.paymentStatus = paymentStatus;
  await order.save();
  if (status === 'Cancelled') await restock(order.items);
  res.json(order);
});
module.exports = router;
