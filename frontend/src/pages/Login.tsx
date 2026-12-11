import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { School } from 'lucide-react';
import { useAuth } from '../auth';
import { ErrorNote, Field } from '../components/ui';
import { errorMessage } from '../lib';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/'} replace />;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email.trim(), password);
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <section className="login-panel">
        <span className="brand-mark large" aria-hidden>
          <School size={26} />
        </span>
        <h1>نظام إدارة المدرسة</h1>
        <p>الطلاب والمعلمون والصفوف والحضور والعلامات، في مكان واحد.</p>
      </section>
      <section className="login-form-side">
        <form className="login-form" onSubmit={submit}>
          <h2>تسجيل الدخول</h2>
          {error && <ErrorNote message={error} />}
          <Field label="البريد الإلكتروني">
            <input
              type="email"
              dir="ltr"
              autoComplete="username"
              required
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="كلمة السر">
            <input
              type="password"
              dir="ltr"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <button type="submit" className="button primary block" disabled={busy}>
            {busy ? 'جارٍ الدخول…' : 'دخول'}
          </button>
        </form>
      </section>
    </div>
  );
}
