import { useState } from 'react';
import { api } from './api';
import Message from './Message';

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(() => location.search === '?new');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState({});
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      onLogin(await api('/auth/' + (isNew ? 'register' : 'login'), 'POST', form));
    } catch (err) { setMsg({ text: err.message, error: true }); }
  }
  return (
    <form className="box" onSubmit={submit}>
      <h1>{isNew ? 'Create account' : 'Log in'}</h1>
      {isNew && <label>Name<input name="name" required value={form.name} onChange={change} /></label>}
      <label>Email<input name="email" type="email" required value={form.email} onChange={change} /></label>
      <label>Password<input name="password" type="password" required minLength={isNew ? 8 : 1} maxLength="128" pattern={isNew ? '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}' : undefined} title="8+ characters with a capital letter, a small letter and a number" value={form.password} onChange={change} /></label>
      {isNew && <small>8+ characters, with A-Z, a-z and a number.</small>}
      <Message msg={msg} />
      <button>{isNew ? 'Register' : 'Log in'}</button>
      <button type="button" className="plain" onClick={() => { setIsNew(!isNew); setMsg({}); }}>
        {isNew ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  );
}
