import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, type AttendanceEntry, type AttendanceStatus } from '../api';
import { Empty, ErrorNote, Field, Loading, PageHeader } from '../components/ui';
import { STATUSES, STATUS_LABELS, blank, errorMessage, isWeekend, isolate, todayIso, useLoad } from '../lib';

export default function Attendance() {
  const [params] = useSearchParams();
  const classes = useLoad(api.classes.list, []);
  const [classId, setClassId] = useState(params.get('class') ?? '');
  const [date, setDate] = useState(todayIso());

  useEffect(() => {
    if (!classId && classes.data?.length) {
      setClassId(String(classes.data[0].id));
    }
  }, [classes.data, classId]);

  return (
    <>
      <PageHeader title="الحضور والغياب" subtitle="سجّل حضور الصف ليوم محدد" />
      {classes.error && <ErrorNote message={classes.error} />}
      <div className="toolbar">
        <Field label="الصف">
          <select value={classId} onChange={(event) => setClassId(event.target.value)}>
            {classes.data?.map((classRoom) => (
              <option key={classRoom.id} value={classRoom.id}>{isolate(classRoom.name)}</option>
            ))}
          </select>
        </Field>
        <Field label="التاريخ">
          <input type="date" max={todayIso()} value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>
      </div>
      {date && isWeekend(date) && <div className="note">هذا اليوم عطلة نهاية الأسبوع.</div>}
      {classes.data?.length === 0 && <Empty>لا توجد صفوف.</Empty>}
      {classId && date && <Sheet key={`${classId}-${date}`} classRoomId={Number(classId)} date={date} />}
    </>
  );
}

function Sheet({ classRoomId, date }: { classRoomId: number; date: string }) {
  const sheet = useLoad(() => api.attendance.sheet(classRoomId, date), [classRoomId, date]);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (sheet.data) {
      setEntries(sheet.data.entries);
    }
  }, [sheet.data]);

  function change(studentId: number, changes: Partial<AttendanceEntry>) {
    setSaved(false);
    setEntries(entries.map((entry) => (entry.studentId === studentId ? { ...entry, ...changes } : entry)));
  }

  function markAllPresent() {
    setSaved(false);
    setEntries(entries.map((entry) => ({ ...entry, status: entry.status ?? 'Present' })));
  }

  const marked = entries.filter((entry): entry is AttendanceEntry & { status: AttendanceStatus } => entry.status !== null);

  async function save() {
    setBusy(true);
    setSaved(false);
    setError('');
    try {
      await api.attendance.save({
        classRoomId,
        date,
        entries: marked.map(({ studentId, status, note }) => ({ studentId, status, note: blank(note ?? '') }))
      });
      setSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (sheet.error) {
    return <ErrorNote message={sheet.error} />;
  }
  if (sheet.loading && !sheet.data) {
    return <Loading />;
  }
  if (entries.length === 0) {
    return <Empty>لا يوجد طلاب في هذا الصف.</Empty>;
  }

  return (
    <section className="card flush">
      <div className="sheet-toolbar">
        <span>تم تحديد {marked.length} من {entries.length} طالب</span>
        <button type="button" className="button" onClick={markAllPresent} disabled={marked.length === entries.length}>
          تحديد الباقين حاضرين
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>الطالب</th>
              <th>الحالة</th>
              <th>ملاحظة</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.studentId}>
                <td className="strong" dir="auto">{entry.studentName}</td>
                <td>
                  <div className="segments" role="radiogroup" aria-label={`حالة ${entry.studentName}`}>
                    {STATUSES.map((status) => (
                      <label key={status} className={`segment ${status.toLowerCase()}`}>
                        <input
                          type="radio"
                          name={`status-${entry.studentId}`}
                          checked={entry.status === status}
                          onChange={() => change(entry.studentId, { status })}
                        />
                        <span>{STATUS_LABELS[status]}</span>
                      </label>
                    ))}
                  </div>
                </td>
                <td>
                  <input
                    className="note-input"
                    maxLength={250}
                    dir="auto"
                    aria-label={`ملاحظة ${entry.studentName}`}
                    value={entry.note ?? ''}
                    onChange={(event) => change(entry.studentId, { note: event.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sheet-footer">
        {error && <ErrorNote message={error} />}
        {saved && <span className="saved" role="status">تم الحفظ</span>}
        <button type="button" className="button primary" onClick={save} disabled={busy || marked.length === 0}>
          {busy ? 'جارٍ الحفظ…' : 'حفظ الحضور'}
        </button>
      </div>
    </section>
  );
}
