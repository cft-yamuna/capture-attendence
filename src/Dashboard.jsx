import { useEffect, useState } from 'react';
import { getDashboardSession, listRsvps, signInToDashboard, signOutOfDashboard } from './supabase.js';

function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

function exportCsv(rows) {
  const records = [
    ['Name', 'Company', 'Attending', 'Registered at', 'Response ID'],
    ...rows.map(row => [row.name, row.company, row.attending ? 'Yes' : 'No', row.created_at, row.id]),
  ];
  const csv = '\uFEFF' + records.map(record => record.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rsvps.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function Dashboard() {
  const [status, setStatus] = useState('checking');
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function loadRows() {
    setStatus('loading');
    setError('');
    try {
      setRows(await listRsvps());
      setStatus('ready');
    } catch (loadError) {
      setError(`Could not load registrations: ${loadError.message}`);
      setStatus('error');
    }
  }

  useEffect(() => {
    let active = true;
    getDashboardSession().then(session => {
      if (!active) return;
      if (session) loadRows();
      else setStatus('signed-out');
    }).catch(sessionError => {
      if (!active) return;
      setError(sessionError.message);
      setStatus('error');
    });
    return () => { active = false; };
  }, []);

  async function handleSignIn(event) {
    event.preventDefault();
    setStatus('signing-in');
    setError('');
    try {
      await signInToDashboard(email, password);
      setPassword('');
      await loadRows();
    } catch (signInError) {
      setError(signInError.message);
      setStatus('signed-out');
    }
  }

  async function handleSignOut() {
    try {
      await signOutOfDashboard();
      setRows([]);
      setStatus('signed-out');
      setError('');
    } catch (signOutError) {
      setError(signOutError.message);
    }
  }

  const signedOut = status === 'signed-out' || status === 'signing-in';
  const attending = rows.filter(row => row.attending).length;

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="container dashboard-header-inner">
          <a href="/" aria-label="Axis Bank Start-Up Social home"><img src="/axis-logo.png" width="349" height="96" alt="Axis Bank" /></a>
          {status === 'ready' || status === 'loading' || status === 'error' ? <button type="button" onClick={handleSignOut}>Sign out</button> : null}
        </div>

      </header>

      <main className="container dashboard-main">
        <div className="dashboard-heading">
          <div>
            <p className="kicker">Start-Up Social</p>
            <h1>Registration dashboard</h1>
            <p>All RSVP responses submitted through the event page.</p>
          </div>
          {status === 'ready' && <div className="dashboard-actions">
            <button type="button" onClick={loadRows}>Refresh</button>
            <button type="button" onClick={() => exportCsv(rows)} disabled={!rows.length}>Export CSV</button>
          </div>}
        </div>

        {status === 'ready' && error && <p className="form-error" role="alert">{error}</p>}

        {signedOut && <form className="dashboard-login" onSubmit={handleSignIn}>
          <h2>Admin sign in</h2>
          <label>Email<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={status === 'signing-in'}>{status === 'signing-in' ? 'Signing in…' : 'Sign in'}</button>
        </form>}

        {(status === 'checking' || status === 'loading') && <p role="status">Loading registrations…</p>}
        {status === 'error' && <div role="alert"><p className="form-error">{error}</p><button type="button" onClick={loadRows}>Try again</button></div>}

        {status === 'ready' && <>
          <div className="dashboard-stats" aria-label="Registration totals">
            <div><span>Total responses</span><strong>{rows.length}</strong></div>
            <div><span>Attending</span><strong>{attending}</strong></div>
            <div><span>Not attending</span><strong>{rows.length - attending}</strong></div>
          </div>
          {rows.length ? <div className="dashboard-table-wrap">
            <table>
              <thead><tr><th scope="col">Name</th><th scope="col">Company</th><th scope="col">Attending</th><th scope="col">Registered at</th><th scope="col">Response ID</th></tr></thead>
              <tbody>{rows.map(row => <tr key={row.id}>
                <td>{row.name}</td><td>{row.company}</td><td>{row.attending ? 'Yes' : 'No'}</td><td>{formatDate(row.created_at)}</td><td>{row.id}</td>
              </tr>)}</tbody>
            </table>
          </div> : <p>No registrations yet.</p>}
        </>}
      </main>
    </div>
  );
}
