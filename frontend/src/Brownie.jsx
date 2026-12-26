import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import './brownie.css';

const hello = { from: 'bot', text: 'Hi, I am Brownie! Ask me anything about shopping here.' };
const quick = ['How do I order?', 'Which size should I pick?', 'Is Cash on Delivery available?'];

export default function Brownie() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([hello]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy, open]);

  async function send(question) {
    if (!question.trim() || busy) return;
    const next = [...messages, { from: 'me', text: question.trim() }];
    setMessages(next); setText(''); setBusy(true);
    try {
      const { reply } = await api('/chat', 'POST', { messages: next });
      setMessages([...next, { from: 'bot', text: reply }]);
    } catch (e) {
      setMessages([...next, { from: 'bot', text: e.message }]);
    }
    setBusy(false);
  }

  return (
    <div className="brownie">
      {open && (
        <div className="b-panel" role="dialog" aria-label="Brownie chat">
          <div className="b-head">🍪 Brownie <small>AI helper, can make mistakes</small></div>
          <div className="b-body">
            {messages.map((m, i) => <p key={i} className={m.from}>{m.text}</p>)}
            {busy && <p className="bot">Typing...</p>}
            <div ref={end} />
          </div>
          <div className="b-quick">{quick.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input aria-label="Message" maxLength="500" placeholder="Ask Brownie..." value={text} onChange={(e) => setText(e.target.value)} />
            <button disabled={busy}>Send</button>
          </form>
        </div>
      )}
      <button className="b-open" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '✕' : '🍪 Ask Brownie'}</button>
    </div>
  );
}
