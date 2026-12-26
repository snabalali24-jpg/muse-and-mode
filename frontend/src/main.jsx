import { useState } from 'react';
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

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const go = useNavigate();
  const { pathname, search } = useLocation();
  const login = ({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    go(user.role === 'admin' ? '/admin' : '/shop');
  };
  const logout = () => { localStorage.clear(); setUser(null); go('/'); };
  return (
    <>
      {pathname !== '/' && <header>
        <NavLink to="/" className="logo">Muse &amp; Mode</NavLink>
        <nav>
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
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Brownie />
    </>
  );
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
