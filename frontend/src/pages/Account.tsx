import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { useUser } from '../auth';
import { ErrorNote, Field, PageHeader } from '../components/ui';
import { errorMessage } from '../lib';

export default function Account() {
  const user = useUser();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    if (next !== confirm) {
      setError('كلمتا السر الجديدتان غير متطابقتين.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await api.auth.changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="تغيير كلمة السر" subtitle={user.email} />
      <form className="card narrow" onSubmit={submit}>
        {error && <ErrorNote message={error} />}
        {saved && <div className="note note-success" role="status">تم تغيير كلمة السر.</div>}
        <Field label="كلمة السر الحالية">
          <input type="password" required dir="ltr" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="كلمة السر الجديدة" hint="6 أحرف على الأقل: حرف كبير وصغير ورقم ورمز.">
          <input type="password" required dir="ltr" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <Field label="تأكيد كلمة السر الجديدة">
          <input type="password" required dir="ltr" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'جارٍ الحفظ…' : 'حفظ'}
        </button>
      </form>
    </>
  );
}
