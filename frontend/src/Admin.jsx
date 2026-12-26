import { useEffect, useState } from 'react';
import { api, money } from './api';
import Message from './Message';

const empty = { title: '', brand: '', category: '', price: '', stock: '', image: '', fabric: '', description: '' };

export default function Admin() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({});
  const [speed, setSpeed] = useState(null);
  useEffect(() => { api('/metrics').then(setSpeed).catch(() => {}); }, []);
  const load = () => Promise.all([api('/products'), api('/orders')])
    .then(([p, o]) => { setProducts(p); setOrders(o); })
    .catch((e) => setMsg({ text: e.message, error: true }));
  useEffect(() => { load(); }, []);

  async function run(action, text) {
    try { await action(); setMsg({ text }); load(); return true; }
    catch (e) { setMsg({ text: e.message, error: true }); return false; }
  }
  async function save(e) {
    e.preventDefault();
    const ok = await run(() => api(editId ? '/products/' + editId : '/products', editId ? 'PUT' : 'POST', form), 'Item saved');
    if (ok) { setForm(empty); setEditId(null); }
  }
  const edit = (p) => {
    setEditId(p._id);
    setForm(Object.fromEntries(Object.keys(empty).map((k) => [k, p[k] ?? ''])));
    scrollTo(0, 0);
  };
  return (
    <section>
      <h1>Admin dashboard</h1>
      {speed && <p>Server speed: p95 {speed.p95} ms (last {speed.requests} requests)</p>}
      <Message msg={msg} />
      <form className="box" onSubmit={save}>
        <h2>{editId ? 'Edit item' : 'Add item'}</h2>
        {Object.keys(empty).map((k) => (
          <label key={k}>{k === 'image' ? 'image link (optional)' : k}
            <input required={!['image', 'fabric', 'description'].includes(k)} type={k === 'price' || k === 'stock' ? 'number' : 'text'}
              min={k === 'price' ? 1 : 0} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </label>
        ))}
        <button>Save item</button>
      </form>
      <h2>Inventory</h2>
      {products.map((p) => (
        <div className="line" key={p._id}>
          <span>{p.title}, {money(p.price)}, stock {p.stock}</span>
          <span>
            <button onClick={() => edit(p)}>Edit</button>{' '}
            <button className="plain" onClick={() => confirm('Delete ' + p.title + '?') && run(() => api('/products/' + p._id, 'DELETE'), 'Item deleted')}>Delete</button>
          </span>
        </div>
      ))}
      <h2>Customer orders</h2>
      {orders.map((o) => (
        <div className="line" key={o._id}>
          <span>{o.user?.name}: {o.items.map((i) => `${i.title} (${i.size || '-'}) x ${i.qty}`).join(', ')} ({money(o.total)})<br />{o.address}<br />
            {o.payment === 'Advance' ? `Advance, ID: ${o.transactionId}` : 'Cash on Delivery'}, {o.paymentStatus}{' '}
            {o.paymentStatus !== 'Paid' && o.status !== 'Cancelled' && (
              <button onClick={() => run(() => api('/orders/' + o._id, 'PUT', { paymentStatus: 'Paid' }), 'Marked as paid')}>Mark paid</button>
            )}
          </span>
          <select aria-label="Order status" value={o.status} disabled={o.status === 'Cancelled'}
            onChange={(e) => run(() => api('/orders/' + o._id, 'PUT', { status: e.target.value }), 'Order updated')}>
            {['Pending', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      ))}
    </section>
  );
}
