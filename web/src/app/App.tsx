import React, { useEffect, useState } from 'react';
import './app.css';

type Mapping = Record<string, string>;

export const App: React.FC = () => {
  // Hooks: keep order stable on every render
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [mappings, setMappings] = useState<Mapping>({});
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [num, setNum] = useState('');
  const [exp, setExp] = useState('');
  const [toast, setToast] = useState('');
  const [editNum, setEditNum] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmNum, setConfirmNum] = useState<string | null>(null);
  const [addConfirmNum, setAddConfirmNum] = useState<string | null>(null);
  const [addConfirmValue, setAddConfirmValue] = useState('');
  const tableRef = React.useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState<string>(() => localStorage.getItem('theme') || 'dark');
  const [sortBy, setSortBy] = useState<'number'|'updated'>('number');
  const [sortDir, setSortDir] = useState<'asc'|'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [updatedAt, setUpdatedAt] = useState<Record<string, number>>({});

  // Apply theme class on root html
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('theme-dark','theme-light');
    html.classList.add(theme === 'dark' ? 'theme-dark' : 'theme-light');
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 1500);
    return () => clearTimeout(t);
  }, [toast]);

  // Close inline edit when clicking outside the table area
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!editNum) return;
      const container = tableRef.current;
      if (container && e.target instanceof Node && !container.contains(e.target)) {
        setEditNum(null);
        setEditValue('');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [editNum]);

  const load = async () => {
    const res = await fetch('/api/mappings', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      setLoggedIn(true);
      setMappings(data);
    } else {
      setLoggedIn(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const el = document.querySelector<HTMLInputElement>('input[placeholder^="Search"]');
        el?.focus(); el?.select();
      }
      if (e.key === 'Escape') {
        if (addConfirmNum) { setAddConfirmNum(null); return; }
        if (confirmNum) { setConfirmNum(null); return; }
        if (editNum) { setEditNum(null); setEditValue(''); return; }
        if (search) { setSearch(''); }
      }
      if (e.key === 'Enter' && document.activeElement instanceof HTMLInputElement) {
        const ph = (document.activeElement as HTMLInputElement).placeholder || '';
        if (ph.includes('Number (1-999)') || ph.includes('Explanation')) {
          const n = Number(num);
          const key = String(n);
          const trimmed = exp.trim();
          if (Number.isInteger(n) && n>=1 && n<=999 && trimmed && trimmed.length<=30 && !mappings.hasOwnProperty(key)) {
            upsert(n, trimmed); setNum(''); setExp('');
          }
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [num, exp, mappings, search, editNum, addConfirmNum, confirmNum]);

  const login = async (path: 'login' | 'signup') => {
    setError(''); setBusy(true);
    const uname = username.trim();
    if (!/^[a-zA-Z0-9_\-]{3,20}$/.test(uname)) { setError('Username must be 3-20 chars: letters, numbers, _ or -'); return; }
    if (password.length < 6 || password.length > 128) { setError('Password must be 6-128 characters long'); return; }
    const res = await fetch(`/api/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password })
    });
    if (res.ok) { await load(); }
    else {
      try { const msg = await res.json(); setError(msg?.error || 'Request failed'); }
      catch { setError('Request failed'); }
    }
    setBusy(false);
  };

  const upsert = async (n: number, explanation: string) => {
    setError('');
    const prev = { ...mappings };
    const key = String(n);
    setMappings({ ...mappings, [key]: explanation });
    const res = await fetch(`/api/mappings/${n}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ explanation })
    });
    if (res.ok) { setToast('Saved'); setUpdatedAt(prev => ({ ...prev, [String(n)]: Date.now() })); }
    else {
      setMappings(prev);
      try { const msg = await res.json(); setError(msg?.error || 'Save failed'); }
      catch { setError('Save failed'); }
    }
  };

  const remove = async (n: number) => {
    setError('');
    const prev = { ...mappings };
    const key = String(n);
    const next = { ...mappings }; delete next[key];
    setMappings(next);
    const res = await fetch(`/api/mappings/${n}`, { method: 'DELETE', credentials: 'include' });
    if (res.ok) { setToast('Deleted'); setUpdatedAt(prev => { const p = { ...prev }; delete p[String(n)]; return p; }); }
    else {
      setMappings(prev);
      try { const msg = await res.json(); setError(msg?.error || 'Delete failed'); }
      catch { setError('Delete failed'); }
    }
  };

  if (!loggedIn) {
    return (
      <div className="center">
        <div className="card auth">
          <h1 className="title" style={{marginBottom:4}}>NumMemo</h1>
          <p className="sub">Turn numbers into memories.</p>
          <div className="space" />
          <div className="row">
            <input className="full" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} />
            <input className="full" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && <div className="error">{error}</div>}
          <div className="row" style={{marginTop:8}}>
            <button className="btn" onClick={() => login('login')}>Log In</button>
            <button className="btn ghost" onClick={() => login('signup')}>Sign Up</button>
          </div>
        </div>
      </div>
    );
  }

  const filtered = Object.entries(mappings).filter(([k, v]) => k.includes(search) || v.toLowerCase().includes(search.toLowerCase()));
  const sorted = filtered.sort((a, b) => {
    if (sortBy === 'number') {
      const na = Number(a[0]); const nb = Number(b[0]);
      return sortDir === 'asc' ? na - nb : nb - na;
    } else {
      const ua = updatedAt[a[0]] || 0; const ub = updatedAt[b[0]] || 0;
      if (ua === ub) {
        const na = Number(a[0]); const nb = Number(b[0]);
        return sortDir === 'asc' ? na - nb : nb - na;
      }
      return sortDir === 'asc' ? ua - ub : ub - ua;
    }
  });
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageItems = sorted.slice(start, start + pageSize);

  return (
    <div className="container">
      {toast && (<div className="toast">{toast}</div>)}
      <div className="header">
        <div>
          <h1 className="title">NumMemo</h1>
          <p className="sub">Turn numbers into memories.</p>
        </div>
        <div className="row right">
          <button className="switch" onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; setTheme(next); localStorage.setItem('theme', next); }}>Theme: {theme === 'dark' ? 'Dark' : 'Light'}</button>
          <button className="logout" onClick={async () => { setError(''); await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); setLoggedIn(false); setMappings({}); setToast('Logged out'); }}>Log Out</button>
        </div>
      </div>

      <div className="card">
        <div className="row">
          <input className="full" placeholder="Search" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {error && <div className="error">{error}</div>}
        <div className="row" style={{marginTop:12}}>
          <input className="full" placeholder="Number (1-999)" value={num} onChange={e => setNum(e.target.value)} />
          <input className="full" placeholder="Explanation (max 30)" maxLength={30} value={exp} onChange={e => setExp(e.target.value)} />
          <button className="btn" onClick={() => {
            const n = Number(num);
            const key = String(n);
            const trimmed = exp.trim();
            if (!Number.isInteger(n) || n < 1 || n > 999) { setError('Enter a number between 1-999'); return; }
            if (!trimmed) { setError('Explanation is required'); return; }
            if (trimmed.length > 30) { setError('Explanation max length is 30'); return; }
            if (mappings.hasOwnProperty(key)) { setAddConfirmNum(key); setAddConfirmValue(trimmed); return; }
            upsert(n, trimmed); setNum(''); setExp('');
          }}>Add</button>
        </div>
      </div>

      <div className="card" ref={tableRef}>
        <div className="toolbar">
          <span className="muted">Sort by</span>
          <select className="select" value={sortBy} onChange={e => { setSortBy(e.target.value as any); setPage(1); }}>
            <option value="number">Number</option>
            <option value="updated">Last Updated</option>
          </select>
          <button className="sortbtn" onClick={() => setSortDir(d => d==='asc'?'desc':'asc')}>{sortDir === 'asc' ? 'Asc' : 'Desc'}</button>
          <span style={{flex:1}} />
          <span className="muted">Rows</span>
          <select className="select" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <button className="sortbtn" disabled={currentPage<=1} onClick={() => setPage(p=>Math.max(1,p-1))}>Prev</button>
          <span className="muted">{currentPage}/{totalPages}</span>
          <button className="sortbtn" disabled={currentPage>=totalPages} onClick={() => setPage(p=>Math.min(totalPages,p+1))}>Next</button>
        </div>
        <table>
          <thead>
            <tr><th align="left">Number</th><th align="left">Explanation</th><th></th></tr>
          </thead>
          <tbody>
            {pageItems.map(([k, v]) => {
              const isEditing = editNum === k;
              return (
                <tr key={k} className={(editNum===k? 'row-active ' : '') + 'row-hover'} onClick={() => { if (editNum !== k) { setEditNum(k); setEditValue(v); } }} style={{cursor:'pointer'}}>
                  <td>{k}</td>
                  <td style={{width:'100%'}}>
                    {isEditing ? (
                      <div className="inline-row" onClick={(e) => e.stopPropagation()}>
                        <div style={{flex:1, maxWidth:520}}>
                          <input className="full" style={{width:'100%'}} maxLength={30} value={editValue} onChange={e => setEditValue(e.target.value)} onKeyDown={e => {
                          if (e.key === 'Enter') { if (editValue.trim()) { upsert(Number(k), editValue.trim()); setEditNum(null); } }
                          if (e.key === 'Escape') { setEditNum(null); setEditValue(''); }
                          }} />
                        </div>
                        <button className="btn" disabled={!editValue.trim() || editValue.trim().length>30 || editValue.trim() === v} onClick={(e) => { e.stopPropagation(); const t = editValue.trim(); if (t && t.length<=30) { upsert(Number(k), t); setEditNum(null); } }}>Save</button>
                        <button className="btn ghost" onClick={(e) => { e.stopPropagation(); setEditNum(null); setEditValue(''); }}>Cancel</button>
                      </div>
                    ) : (
                      <span className="muted" style={{display:'inline-block', maxWidth:520, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{v}</span>
                    )}
                  </td>
                  <td align="right"><button className="btn danger" onClick={(e) => { e.stopPropagation(); setConfirmNum(k); }}>Delete</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {confirmNum && (
        <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) setConfirmNum(null); }}>
          <div className="confirm">
            <h3 className="title" style={{fontSize:18, marginTop:0}}>Delete mapping</h3>
            <p className="sub">Are you sure you want to delete number {confirmNum}?</p>
            <div className="row" style={{marginTop:12, justifyContent:'flex-end'}}>
              <button className="btn ghost" onClick={() => setConfirmNum(null)}>Cancel</button>
              <button className="btn danger" onClick={() => { const n = Number(confirmNum); setConfirmNum(null); remove(n); }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {addConfirmNum && (
        <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) setAddConfirmNum(null); }}>
          <div className="confirm">
            <h3 className="title" style={{fontSize:18, marginTop:0}}>Number already exists</h3>
            <p className="sub">Number {addConfirmNum} already has an explanation. Overwrite the old one?</p>
            <div className="row" style={{marginTop:12, justifyContent:'flex-end'}}>
              <button className="btn ghost" onClick={() => { setAddConfirmNum(null); setNum(''); setExp(''); }}>No</button>
              <button className="btn" onClick={() => { const n = Number(addConfirmNum); const v = addConfirmValue.trim(); setAddConfirmNum(null); setAddConfirmValue(''); if (v) { upsert(n, v); setNum(''); setExp(''); } }}>Yes, overwrite</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
