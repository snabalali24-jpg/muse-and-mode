import { Link } from 'react-router-dom';
export default function NotFound() {
  return <section className="box"><h1>404</h1><p>This page does not exist.</p><Link to="/shop">Go to the shop</Link></section>;
}
