import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from './api';
import './landing.css';

const clothesOnly = ['Jackets', 'Sweaters', 'Shirts', 'Polos', 'Pants'];

export default function Landing({ user, logout }) {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    api('/products')
      .then((list) => {
        const clothes = list.filter((p) => p.image && clothesOnly.includes(p.category));
        const oneEach = [...new Map(clothes.map((p) => [p.category, p])).values()];
        setItems(oneEach.slice(0, 5));
      })
      .catch(() => {});
  }, []);

  const chosen = items[active];

  return (
    <div className="terra">
      <nav className="t-nav">
        <div>
          <Link className="pill solid" to="/">Home</Link>
          <Link className="pill" to="/shop">Shop</Link>
          {user && <Link className="pill" to="/cart">Cart</Link>}
          {user?.role === 'admin' && <Link className="pill" to="/admin">Admin</Link>}
        </div>
        <div>
          {user ? <button className="pill" onClick={logout}>Log out</button> : (
            <>
              <Link className="pill" to="/login">Log in</Link>
              <Link className="pill solid" to="/login?new">Register →</Link>
            </>
          )}
        </div>
      </nav>

      <ul className="t-list"><li>— Comfort</li><li>— Colour</li><li>— Confidence</li></ul>

      <div className="t-title">
        <h1 className="t-word">MUSE</h1>
        <span className="t-script">&amp; mode</span>
      </div>

      <div className="rail">
        {items.map((p, i) => (
          <button key={p._id} className={'hanger' + (i === active ? ' on' : '')}
            onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}>
            <img src={p.image} alt={p.title} />
          </button>
        ))}
      </div>

      <div className="t-bottom">
        {chosen && (
          <div className="glass">
            <b>{chosen.title}</b>
            <span>{chosen.category} · {money(chosen.price)}</span>
            <Link to="/shop">View in store →</Link>
          </div>
        )}
        <p>A wardrobe that moves with you, from easy everyday pieces to warm winter layers.</p>
        <p>Choose your pieces, add them to the cart and follow your order.</p>
      </div>
    </div>
  );
}
