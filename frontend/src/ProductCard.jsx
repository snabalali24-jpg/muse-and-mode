import { Link } from 'react-router-dom';
import { money } from './api';
export default function ProductCard({ product, onAdd }) {
  const { title, brand, category, price, stock, image } = product;
  return (
    <article className="card">
      <Link to={'/product/' + product._id}>
      {image ? <img loading="lazy" decoding="async" width="600" height="800" src={image} alt={title} /> : <div className="swatch" aria-hidden="true">{title[0]}</div>}
      </Link>
      <h3><Link to={'/product/' + product._id}>{title}</Link></h3>
      <p>Brand: {brand}<br />Category: {category}</p>
      <p><b>{money(price)}</b></p>
      <button disabled={!stock} onClick={() => onAdd(product)}>{stock ? 'Choose size' : 'Out of stock'}</button>
    </article>
  );
}
