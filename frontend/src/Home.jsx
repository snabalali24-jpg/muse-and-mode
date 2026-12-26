import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import ProductCard from './ProductCard';
import Message from './Message';
import Carousel from './Carousel';
import './editorial.css';

// card title -> database categories
const groups = {
  'Pants': ['Pants'],
  'Button-Down Shirts': ['Shirts'],
  'Sweaters': ['Sweaters'],
  'Polo Shirts': ['Polos'],
  'Jackets': ['Jackets'],
};

export default function Home({ user }) {
  const [all, setAll] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [msg, setMsg] = useState({});
  const go = useNavigate();
  const showError = (e) => setMsg({ text: e.message, error: true });

  useEffect(() => {
    api('/categories').then(setCategories).catch(showError);
    api('/products').then(setAll).catch(showError);
  }, []);
  useEffect(() => {
    const group = groups[category];
    const single = group ? (group.length === 1 ? group[0] : '') : category;
    api('/products?' + new URLSearchParams({ search, category: single }))
      .then((list) => setProducts(group ? list.filter((p) => group.includes(p.category)) : list))
      .catch(showError);
  }, [search, category]);

  const pictureFor = (name) => all.find((p) => p.image && groups[name].includes(p.category))?.image;
  const shop = () => document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });

  // uses public/images/model.jpg; if it is missing, shows a jacket photo
  const useFallback = (e) => {
    const other = pictureFor('Jackets');
    if (other && !e.target.src.endsWith(other)) e.target.src = other;
  };

  // a size must be chosen first, so this opens the product page
  const add = (p) => go('/product/' + p._id);

  return (
    <>
      <section className="ed-hero">
        <div className="ed-copy">
          <p className="ed-season">NEW SEASON — 2026</p>
          <h1>Dress beyond the ordinary.</h1>
          <p className="ed-sub">A curated wardrobe for every version of you.</p>
          <button className="ed-cta" onClick={shop}>EXPLORE COLLECTION</button>
        </div>
        <div className="ed-photo">
          {all.length > 0 && <img src="/images/model.jpg" alt="Model wearing the new season" onError={useFallback} />}
        </div>
        <span className="ed-muse" aria-hidden="true">MUSE</span>
      </section>

      <h2 className="heading">Shop by category</h2>
      <div className="ed-cats">
        {Object.keys(groups).map((name) => (
          <button key={name} className="ed-cat" onClick={() => { setCategory(name); shop(); }}>
            {pictureFor(name) && <img src={pictureFor(name)} alt="" />}
            <span>{name}</span>
          </button>
        ))}
      </div>

      <Carousel items={all} onAdd={add} />

      <section id="shop">
        <h2 className="heading">Shop all</h2>
        <div className="row">
          <input aria-label="Search" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {[...new Set([...Object.keys(groups), ...categories.filter((c) => !Object.values(groups).flat().includes(c))])]
              .map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <Message msg={msg} />
        <div className="grid">{products.map((p) => <ProductCard key={p._id} product={p} onAdd={add} />)}</div>
        {!products.length && <p>No items found.</p>}
      </section>
    </>
  );
}
