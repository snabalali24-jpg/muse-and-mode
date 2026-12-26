import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';
import Message from './Message';

const stars = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));

export default function Reviews({ id, user }) {
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState({});
  const showError = (e) => setMsg({ text: e.message, error: true });

  useEffect(() => {
    setReviews([]); setRating(0); setComment(''); setMsg({});
    api(`/products/${id}/reviews`).then(setReviews).catch(showError);
  }, [id]);

  async function submit(e) {
    e.preventDefault();
    try {
      setReviews(await api(`/products/${id}/reviews`, 'POST', { rating, comment }));
      setComment(''); setRating(0);
      setMsg({ text: 'Thank you for your review' });
    } catch (err) { showError(err); }
  }

  const total = reviews.length;
  const average = total ? reviews.reduce((s, r) => s + r.rating, 0) / total : 0;

  return (
    <section className="reviews">
      <h2 className="heading">Customer reviews</h2>
      {total ? (
        <div className="summary">
          <div>
            <b>{average.toFixed(1)}</b> out of 5
            <p className="gold">{stars(average)}</p>
            <p>{total} {total === 1 ? 'review' : 'reviews'}</p>
          </div>
          <div>
            {[5, 4, 3, 2, 1].map((n) => {
              const count = reviews.filter((r) => r.rating === n).length;
              return (
                <p className="bar" key={n}>{n} ★ <progress max={total} value={count} /> {count}</p>
              );
            })}
          </div>
        </div>
      ) : <p>No reviews yet. Be the first to write one.</p>}

      {user ? (
        <form className="box" onSubmit={submit}>
          <div className="pick">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} aria-label={`${n} stars`} onClick={() => setRating(n)}>{n <= rating ? '★' : '☆'}</button>
            ))}
          </div>
          <label>Your review<textarea required minLength="3" maxLength="500" rows="3" value={comment} onChange={(e) => setComment(e.target.value)} /></label>
          <Message msg={msg} />
          <button>Submit review</button>
        </form>
      ) : <p><Link to="/login">Log in</Link> to write a review.</p>}

      {reviews.map((r) => (
        <article className="review" key={r._id}>
          <span className="gold">{stars(r.rating)}</span>
          <p>{r.comment}</p>
          <small>{r.name}, {new Date(r.createdAt).toLocaleDateString()}</small>
        </article>
      ))}
    </section>
  );
}
