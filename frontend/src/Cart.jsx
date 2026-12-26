import { useEffect, useRef, useState } from 'react';
import { api, money } from './api';
import Message from './Message';

export default function Cart() {
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [address, setAddress] = useState('');
  const [msg, setMsg] = useState({});
  const key = useRef(crypto.randomUUID()); // same key on a retry, so no double order
  const [payment, setPayment] = useState('COD');
  const [transactionId, setTransactionId] = useState('');
  const showError = (e) => setMsg({ text: e.message, error: true });
  const load = () => Promise.all([api('/cart'), api('/orders')])
    .then(([c, o]) => { setItems(c); setOrders(o); }).catch(showError);
  useEffect(() => { load(); }, []);

  const setQty = (id, qty, size) => api('/cart/' + id, 'PUT', { qty, size }).then((c) => { setItems(c); setMsg({}); }).catch(showError);
  async function order(e) {
    e.preventDefault();
    try {
      await api('/orders', 'POST', { address, payment, transactionId }, { 'Idempotency-Key': key.current });
      key.current = crypto.randomUUID();
      setTransactionId('');
      setMsg({ text: 'Order placed' });
      setAddress('');
      load();
    } catch (err) { showError(err); }
  }
  const total = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  return (
    <section>
      <h1>Your cart</h1>
      <Message msg={msg} />
      {items.map(({ product, size, qty }) => (
        <div className="line" key={product._id + size}>
          <span>{product.title}, size {size || '?'} ({money(product.price)})</span>
          <span>
            <button aria-label="Less" onClick={() => setQty(product._id, qty - 1, size)}>-</button> {qty}{' '}
            <button aria-label="More" onClick={() => setQty(product._id, qty + 1, size)}>+</button>{' '}
            <button className="plain" onClick={() => setQty(product._id, 0, size)}>Remove</button>
          </span>
        </div>
      ))}
      {items.length ? (
        <form className="box" onSubmit={order}>
          <h2>Total: {money(total)}</h2>
          <label>Delivery address<input required minLength="10" value={address} onChange={(e) => setAddress(e.target.value)} /></label>
          <fieldset>
            <legend>Payment method</legend>
            {[['COD', 'Cash on Delivery'], ['Advance', 'Pay in advance']].map(([value, text]) => (
              <label key={value} className="choice">
                <input type="radio" name="payment" checked={payment === value} onChange={() => setPayment(value)} /> {text}
              </label>
            ))}
          </fieldset>
          {payment === 'Advance' && (
            <>
              <p>Demo project: do not send real money. Enter any sample transaction ID, such as DEMO123456.</p>
              <label>Transaction ID<input required minLength="6" maxLength="30" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} /></label>
            </>
          )}
          <button>Place order</button>
        </form>
      ) : <p>Your cart is empty.</p>}
      <h2>Your orders</h2>
      {orders.map((o) => (
        <div className="line" key={o._id}>
          <span>{o.items.map((i) => `${i.title} (${i.size || '-'}) x ${i.qty}`).join(', ')}</span>
          <span>{money(o.total)}, {o.payment === 'Advance' ? 'Advance' : 'Cash on Delivery'} ({o.paymentStatus}), {o.status}</span>
        </div>
      ))}
    </section>
  );
}
