import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, money } from './api';
import Message from './Message';
import Reviews from './Reviews';
import './product.css';

export default function Product({ user }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [size, setSize] = useState('');
  const [msg, setMsg] = useState({});
  const go = useNavigate();
  const showError = (e) => setMsg({ text: e.message, error: true });

  useEffect(() => {
    setProduct(null); setSize(''); setMsg({}); scrollTo(0, 0);
    api('/products/' + id).then((p) => {
      setProduct(p);
      return api('/products?' + new URLSearchParams({ category: p.category }))
        .then((list) => setRelated(list.filter((x) => x._id !== p._id).slice(0, 4)));
    }).catch(showError);
  }, [id]);

  async function add() {
    if (!size) return setMsg({ text: 'Please choose a size', error: true });
    if (!user) return go('/login');
    try {
      const cart = await api('/cart');
      const current = cart.find((i) => i.product._id === id && i.size === size)?.qty || 0;
      await api('/cart/' + id, 'PUT', { qty: current + 1, size });
      setMsg({ text: `Size ${size} added to cart` });
    } catch (e) { showError(e); }
  }

  if (!product) return msg.text ? <Message msg={msg} /> : <p>Loading...</p>;

  return (
    <>
      <p><Link to="/shop">← Back to shop</Link></p>
      <div className="pd">
        <div className="pd-photo">{product.image && <img src={product.image} alt={product.title} />}</div>
        <div>
          <p>{product.brand} · {product.category}</p>
          <h1>{product.title}</h1>
          <p className="pd-price">{money(product.price)}</p>
          <p>{product.description || 'Description will be added soon.'}</p>
          {product.fabric && <p><b>Fabric:</b> {product.fabric}</p>}
          <p><b>Select size</b></p>
          <div className="pd-sizes">
            {['S', 'M', 'L', 'XL'].map((s) => (
              <button key={s} className={s === size ? 'on' : ''} aria-pressed={s === size}
                onClick={() => { setSize(s); setMsg({}); }}>{s}</button>
            ))}
          </div>
          <button className="pd-add" disabled={!product.stock} onClick={add}>
            {product.stock ? 'Add to cart' : 'Out of stock'}
          </button>
          <Message msg={msg} />
        </div>
      </div>
      <Reviews id={id} user={user} />
      {related.length > 0 && <h2 className="heading">You may also like</h2>}
      <div className="grid">
        {related.map((p) => (
          <Link className="card" key={p._id} to={'/product/' + p._id}>
            <img loading="lazy" decoding="async" width="600" height="800" src={p.image} alt={p.title} />
            <h3>{p.title}</h3>
            <p>{money(p.price)}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
