import React, { useEffect, useMemo, useRef, useState } from 'react';

/* Regalista — regalo en grupo por enlace, sin registro.
   Demo: todo vive en el navegador (localStorage) y el enlace compartido
   lleva el evento codificado en el hash de la URL. Sin pagos reales. */

interface Contribution { id: string; name: string; amount: number }
interface Idea { id: string; title: string; price: number; votes: string[]; buyer?: string; bought?: boolean }
interface GiftEvent {
  id: string; person: string; date: string; goal: number; note: string;
  contributions: Contribution[]; ideas: Idea[];
}

const KEY = 'regalista:v2';
const uid = () => Math.random().toString(36).slice(2, 9);
const eur = (n: number) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 });

const sample = (): GiftEvent[] => {
  const d = new Date(); d.setDate(d.getDate() + 9);
  return [{
    id: uid(), person: 'Marta', date: d.toISOString().slice(0, 10), goal: 90,
    note: 'Le encanta el café de especialidad y los vinilos. Nada de perfumes, por favor.',
    contributions: [
      { id: uid(), name: 'Adrián', amount: 15 }, { id: uid(), name: 'Lucía', amount: 15 },
      { id: uid(), name: 'Pablo', amount: 10 }, { id: uid(), name: 'Sara', amount: 15 },
    ],
    ideas: [
      { id: uid(), title: 'Cafetera de filtro + café de especialidad', price: 64, votes: ['Adrián', 'Lucía', 'Sara'] },
      { id: uid(), title: 'Vinilo edición limitada', price: 42, votes: ['Pablo'] },
      { id: uid(), title: 'Taller de cerámica para dos', price: 80, votes: ['Lucía', 'Adrián'] },
    ],
  }];
};

const encodeEvent = (e: GiftEvent) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(e)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decodeEvent = (s: string): GiftEvent | null => {
  try {
    const b = s.replace(/-/g, '+').replace(/_/g, '/');
    const e = JSON.parse(decodeURIComponent(escape(atob(b))));
    return e && e.person && Array.isArray(e.ideas) ? e : null;
  } catch { return null; }
};

const daysLeft = (date: string) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((new Date(date + 'T00:00:00').getTime() - today.getTime()) / 86400000);
};

export default function App() {
  const [events, setEvents] = useState<GiftEvent[]>(() => {
    const hash = window.location.hash.match(/#e=([\w-]+)/);
    if (hash) { const e = decodeEvent(hash[1]); if (e) return [e]; }
    try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* demo */ }
    return sample();
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [me, setMe] = useState(() => localStorage.getItem(KEY + ':me') || '');
  const [toast, setToast] = useState('');
  const [burst, setBurst] = useState(0);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(events)); }, [events]);
  useEffect(() => { localStorage.setItem(KEY + ':me', me); }, [me]);
  useEffect(() => { if (!activeId && events[0]) setActiveId(events[0].id); }, [events, activeId]);

  const ev = events.find(e => e.id === activeId) || events[0];
  const showToast = (msg: string) => {
    setToast(msg); window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3200);
  };
  const update = (id: string, fn: (e: GiftEvent) => GiftEvent) =>
    setEvents(prev => prev.map(e => (e.id === id ? fn(e) : e)));

  const share = async (e: GiftEvent) => {
    const url = `${window.location.origin}${window.location.pathname}#e=${encodeEvent(e)}`;
    const text = `🎁 Cumple de ${e.person}: bote, ideas y quién compra, todo aquí. Sin registro:`;
    try {
      if (navigator.share) { await navigator.share({ title: `Regalo para ${e.person}`, text, url }); return; }
      throw new Error('no share');
    } catch {
      try { await navigator.clipboard.writeText(`${text} ${url}`); showToast('Enlace copiado. Pégalo en el grupo de WhatsApp 📲'); }
      catch { showToast(url); }
    }
  };

  /* --- formularios --- */
  const [form, setForm] = useState({ person: '', date: '', goal: 60, note: '' });
  const createEvent = (evSubmit: React.FormEvent) => {
    evSubmit.preventDefault();
    if (!form.person.trim() || !form.date) return;
    const e: GiftEvent = { id: uid(), person: form.person.trim(), date: form.date, goal: Math.max(1, form.goal), note: form.note.trim(), contributions: [], ideas: [] };
    setEvents(prev => [e, ...prev]); setActiveId(e.id);
    setForm({ person: '', date: '', goal: 60, note: '' });
    showToast(`Evento creado. Ahora comparte el enlace con el grupo 🎉`);
  };

  const copySummary = async (e: GiftEvent) => {
    const tot = e.contributions.reduce((a, c) => a + c.amount, 0);
    const top = [...e.ideas].sort((a, b) => b.votes.length - a.votes.length)[0];
    const lines = [
      `🎂 Cumple de ${e.person} (${new Date(e.date + 'T00:00:00').toLocaleDateString('es-ES')})`,
      `💸 Bote: ${eur(tot)} de ${eur(e.goal)}${tot < e.goal ? ` — faltan ${eur(e.goal - tot)}` : ' — ¡objetivo conseguido!'}`,
      top ? `🏆 Idea ganadora: ${top.title} (${eur(top.price)}, ${top.votes.length} votos)${top.buyer ? ` · lo compra ${top.buyer}` : ' · falta quién lo compre'}` : '💡 Aún sin ideas, proponed alguna',
      `👉 Participa aquí: ${window.location.origin}${window.location.pathname}#e=${encodeEvent(e)}`,
    ].join('\n');
    try { await navigator.clipboard.writeText(lines); showToast('Resumen copiado para el grupo 📋'); }
    catch { showToast(lines); }
  };
  const deleteEvent = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id)); setActiveId(null);
    showToast('Evento borrado');
  };

  const [contrib, setContrib] = useState(10);
  const addContribution = () => {
    if (!ev) return;
    const name = me.trim() || 'Anónimo';
    update(ev.id, e => ({ ...e, contributions: [...e.contributions, { id: uid(), name, amount: Math.max(1, contrib) }] }));
    setBurst(b => b + 1); showToast(`¡Gracias, ${name}! Bote actualizado 💸`);
  };

  const [idea, setIdea] = useState({ title: '', price: 30 });
  const addIdea = (evSubmit: React.FormEvent) => {
    evSubmit.preventDefault(); if (!ev || !idea.title.trim()) return;
    update(ev.id, e => ({ ...e, ideas: [...e.ideas, { id: uid(), title: idea.title.trim(), price: Math.max(0, idea.price), votes: me.trim() ? [me.trim()] : [] }] }));
    setIdea({ title: '', price: 30 });
  };
  const toggleVote = (ideaId: string) => {
    if (!ev) return;
    const name = me.trim() || 'Anónimo';
    update(ev.id, e => ({ ...e, ideas: e.ideas.map(i => i.id !== ideaId ? i : { ...i, votes: i.votes.includes(name) ? i.votes.filter(v => v !== name) : [...i.votes, name] }) }));
  };
  const claim = (ideaId: string) => {
    if (!ev) return;
    const name = me.trim() || 'Anónimo';
    update(ev.id, e => ({ ...e, ideas: e.ideas.map(i => i.id !== ideaId ? i : { ...i, buyer: i.buyer === name ? undefined : name, bought: i.buyer === name ? false : i.bought }) }));
    showToast('Marcado: tú lo compras, nadie lo repite ✅');
  };
  const markBought = (ideaId: string) => {
    if (!ev) return;
    update(ev.id, e => ({ ...e, ideas: e.ideas.map(i => i.id === ideaId ? { ...i, bought: !i.bought } : i) }));
    setBurst(b => b + 1);
  };

  /* --- amigo invisible --- */
  const [santaNames, setSantaNames] = useState('');
  const [santa, setSanta] = useState<Record<string, string> | null>(null);
  const [revealed, setRevealed] = useState<string | null>(null);
  const drawSanta = () => {
    const names = [...new Set(santaNames.split(/[\n,]/).map(s => s.trim()).filter(Boolean))];
    if (names.length < 3) { showToast('Mete al menos 3 nombres para el amigo invisible'); return; }
    let shuffled = [...names];
    do { shuffled = [...names].sort(() => Math.random() - 0.5); } while (shuffled.some((n, i) => n === names[i]));
    const map: Record<string, string> = {};
    names.forEach((n, i) => { map[n] = shuffled[i]; });
    setSanta(map); setRevealed(null);
  };

  const total = useMemo(() => ev ? ev.contributions.reduce((s, c) => s + c.amount, 0) : 0, [ev]);
  const people = useMemo(() => ev ? new Set(ev.contributions.map(c => c.name)).size : 0, [ev]);
  const sortedIdeas = useMemo(() => ev ? [...ev.ideas].sort((a, b) => b.votes.length - a.votes.length) : [], [ev]);
  const dl = ev ? daysLeft(ev.date) : 0;

  return (
    <div className="page">
      {burst > 0 && <div key={burst} className="burst" aria-hidden>{['🎁','🎉','✨','🎈','💸'].map((e, i) => <span key={i} style={{ left: `${12 + i * 18}%`, animationDelay: `${i * 0.07}s` }}>{e}</span>)}</div>}
      <header className="hero">
        <div className="logo">🎁 Regalista</div>
        <h1>El regalo en grupo,<br /><span className="grad">sin caos de WhatsApp.</span></h1>
        <p>Crea el cumpleaños, comparte <strong>un enlace</strong> y que el grupo ponga el bote, vote la idea y marque quién lo compra. Sin registro, sin descargar nada.</p>
        <p className="demo">Demo: no hay pagos reales ni cuentas; todo queda en tu navegador y en el enlace que compartas.</p>
      </header>

      <main className="grid">
        <section className="card">
          <h2>1 · Crea el evento</h2>
          <form onSubmit={createEvent} className="form">
            <label>¿Quién cumple años?<input value={form.person} onChange={e => setForm({ ...form, person: e.target.value })} placeholder="Marta" required /></label>
            <div className="row">
              <label>Fecha<input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required /></label>
              <label>Objetivo del bote (€)<input type="number" min={1} value={form.goal} onChange={e => setForm({ ...form, goal: +e.target.value })} /></label>
            </div>
            <label>Pistas (gustos, tallas, qué evitar…)<textarea value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Le gusta… / Nada de…" rows={2} /></label>
            <button className="primary" type="submit">Crear y compartir 🎉</button>
          </form>
          <label className="me">Tu nombre en el grupo
            <input value={me} onChange={e => setMe(e.target.value)} placeholder="Adrián" />
          </label>
          {events.length > 1 && (
            <div className="chips">
              {events.map(e => <button key={e.id} className={ev?.id === e.id ? 'chip active' : 'chip'} onClick={() => setActiveId(e.id)}>{e.person}</button>)}
            </div>
          )}
        </section>

        {ev && (
          <section className="card event">
            <div className="event-head">
              <div>
                <h2>🎂 Cumple de {ev.person}</h2>
                <p className="muted">{new Date(ev.date + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })} · {dl > 0 ? `faltan ${dl} días${dl <= 3 ? ' ⏰ ¡a correr!' : ''}` : dl === 0 ? '¡es hoy! 🎉' : `fue hace ${-dl} días`}</p>
                {ev.note && <p className="note">💡 {ev.note}</p>}
              </div>
              <div className="row">
                <button className="primary" onClick={() => share(ev)}>Compartir enlace 📲</button>
                <button onClick={() => copySummary(ev)}>Resumen para el grupo 📋</button>
              </div>
            </div>

            <h3>2 · El bote</h3>
            <div className="pot">
              <div className="pot-nums"><strong>{eur(total)}</strong><span>de {eur(ev.goal)} · {people} {people === 1 ? 'persona' : 'personas'}{people > 0 && total < ev.goal ? ` · faltan ${eur(ev.goal - total)}` : ''}{total >= ev.goal ? ' · 🎉 objetivo conseguido' : ''}</span></div>
              <div className="bar" role="progressbar" aria-valuenow={Math.min(100, Math.round(total / ev.goal * 100))} aria-valuemin={0} aria-valuemax={100}>
                <div style={{ width: `${Math.min(100, total / ev.goal * 100)}%` }} />
              </div>
              <div className="row">
                {[5, 10, 15, 20].map(n => <button key={n} className={contrib === n ? 'chip active' : 'chip'} onClick={() => setContrib(n)}>{n} €</button>)}
                <button className="primary grow" onClick={addContribution}>Poner {eur(contrib)} en el bote</button>
              </div>
              {ev.contributions.length > 0 && <p className="muted small">{ev.contributions.map(c => `${c.name} ${eur(c.amount)}`).join(' · ')}</p>}
            </div>

            <h3>3 · Ideas: vota y que alguien lo compre</h3>
            <form onSubmit={addIdea} className="row">
              <input className="grow" value={idea.title} onChange={e => setIdea({ ...idea, title: e.target.value })} placeholder="Nueva idea de regalo…" />
              <input className="price" type="number" min={0} value={idea.price} onChange={e => setIdea({ ...idea, price: +e.target.value })} aria-label="Precio en euros" />
              <button type="submit">Añadir</button>
            </form>
            <ul className="ideas">
              {sortedIdeas.map((i, idx) => (
                <li key={i.id} className={i.bought ? 'idea bought' : 'idea'}>
                  <div className="idea-main">
                    <strong>{idx === 0 && i.votes.length > 0 ? '🏆 ' : ''}{i.title}</strong>
                    <span className="muted">{eur(i.price)}{i.price <= total ? ' · cabe en el bote ✅' : ` · faltan ${eur(i.price - total)}`}</span>
                    {i.buyer && <span className="buyer">{i.bought ? `🎁 Comprado por ${i.buyer}` : `🛒 Lo compra ${i.buyer} — no lo repitas`}</span>}
                  </div>
                  <div className="idea-actions">
                    <button className={i.votes.includes(me.trim() || 'Anónimo') ? 'chip active' : 'chip'} onClick={() => toggleVote(i.id)}>❤️ {i.votes.length}</button>
                    <button className="chip" onClick={() => claim(i.id)}>{i.buyer === (me.trim() || 'Anónimo') ? 'Ya no lo compro' : 'Lo compro yo'}</button>
                    {i.buyer && <button className="chip" onClick={() => markBought(i.id)}>{i.bought ? 'Desmarcar' : 'Comprado ✓'}</button>}
                  </div>
                </li>
              ))}
              {sortedIdeas.length === 0 && <li className="muted">Aún no hay ideas. Propón la primera 👆</li>}
            </ul>
          </section>
        )}

        <section className="card">
          <h2>🎅 Amigo invisible en 10 segundos</h2>
          <p className="muted">Un nombre por línea. Cada uno toca su nombre y ve en secreto a quién le regala.</p>
          <textarea value={santaNames} onChange={e => setSantaNames(e.target.value)} rows={5} placeholder={'Adrián\nLucía\nPablo\nSara'} />
          <button className="primary" onClick={drawSanta}>Hacer el sorteo 🎲</button>
          {santa && (
            <div className="chips">
              {Object.keys(santa).map(n => (
                <button key={n} className="chip" onClick={() => setRevealed(revealed === n ? null : n)}>
                  {revealed === n ? `${n} → 🎁 ${santa[n]}` : `Soy ${n} 👀`}
                </button>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>Regalista demo · Sin registro, sin app, sin pagos reales. El enlace lleva el evento dentro; quien lo abre, participa.</p>
        {ev && <button className="link" onClick={() => deleteEvent(ev.id)}>Borrar este evento</button>}{' · '}
        <button className="link" onClick={() => { setEvents(sample()); setActiveId(null); showToast('Demo reiniciada'); }}>Reiniciar demo</button>
      </footer>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
