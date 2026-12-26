import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Home from './Home';
import Landing from './Landing';
import Auth from './Auth';
import Cart from './Cart';
import Product from './Product';
import Brownie from './Brownie';
import Admin from './Admin';
import './style.css';
import './fixes.css';
import NotFound from './NotFound';
import { api } from './api';

localStorage.removeItem('token'); // tokens are now in an HttpOnly cookie
const pages = {
  '/': ['Muse & Mode', 'Muse & Mode online clothing store.'],
  '/shop': ['Shop', 'Shop pants, shirts, sweaters, polos and jackets.'],
  '/login': ['Log in', 'Log in or create your Muse & Mode account.'],
  '/cart': ['Cart and orders', 'Your cart and orders.'],
  '/admin': ['Admin', 'Store management.'],
};

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const go = useNavigate();
  const { pathname, search } = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    setMenu(false);
    const [title, description] = pages[pathname] || (pathname.startsWith('/product/') ? ['Product', 'Sizes, price and reviews.'] : ['Page not found', 'This page does not exist.']);
    document.title = pathname === '/' ? title : `${title} | Muse & Mode`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [pathname]);
  const login = ({ user }) => {
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    go(user.role === 'admin' ? '/admin' : '/shop');
  };
  const logout = () => { api('/auth/logout', 'POST').catch(() => {}); localStorage.clear(); setUser(null); go('/'); };
  return (
    <>
      {pathname !== '/' && <header>
        <NavLink to="/" className="logo">Muse &amp; Mode</NavLink>
        <button className="burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>☰</button>
        <nav className={menu ? 'open' : ''}>
          <NavLink to="/shop">Shop</NavLink>
          {user && <NavLink to="/cart">Cart and orders</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          {user ? <button onClick={logout}>Log out</button> : <NavLink to="/login">Log in</NavLink>}
        </nav>
      </header>}
      <main className={pathname === '/' ? 'full' : ''}>
        <Routes>
          <Route path="/" element={<Landing user={user} logout={logout} />} />
          <Route path="/shop" element={<Home user={user} />} />
          <Route path="/product/:id" element={<Product user={user} />} />
          <Route path="/login" element={<Auth key={search} onLogin={login} />} />
          <Route path="/cart" element={user ? <Cart /> : <Navigate to="/login" />} />
          <Route path="/admin" element={user?.role === 'admin' ? <Admin /> : <Navigate to="/login" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {pathname !== '/' && <footer className="site"><b>Muse &amp; Mode</b><NavLink to="/shop">Shop</NavLink><NavLink to="/cart">Cart and orders</NavLink><small>© 2026 Muse &amp; Mode</small></footer>}
      <Brownie />
    </>
  );
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
