import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { money } from './api';
import './carousel.css';

export default function Carousel({ items, onAdd }) {
  const track = useRef(null);
  const [paused, setPaused] = useState(false);

  const move = (direction) => {
    const box = track.current;
    if (!box?.firstElementChild) return;
    const step = box.firstElementChild.offsetWidth + 18;
    const atEnd = box.scrollLeft + box.clientWidth >= box.scrollWidth - 5;
    if (direction > 0 && atEnd) box.scrollTo({ left: 0, behavior: 'smooth' });
    else box.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => move(1), 2500);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section className="carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="c-head">
        <h2 className="heading">New arrivals</h2>
        <div>
          <button aria-label="Previous" onClick={() => move(-1)}>←</button>{' '}
          <button aria-label="Next" onClick={() => move(1)}>→</button>
        </div>
      </div>
      <div className="track" ref={track}>
        {items.map((p) => (
          <article className="slide" key={p._id}>
            <Link to={'/product/' + p._id}><img loading="lazy" decoding="async" width="600" height="800" src={p.image} alt={p.title} /></Link>
            <h3>{p.title}</h3>
            <p>{money(p.price)}</p>
            <button disabled={!p.stock} onClick={() => onAdd(p)}>{p.stock ? 'Choose size' : 'Out of stock'}</button>
          </article>
        ))}
      </div>
    </section>
  );
}
