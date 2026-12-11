import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, type Assessment } from '../api';
import { Empty, ErrorNote, Field, Loading, PageHeader } from '../components/ui';
import { errorMessage, isolate, todayIso, useLoad } from '../lib';

const NEW_ASSESSMENT = '__new__';

export default function Grades() {
  const [params] = useSearchParams();
  const classSubjects = useLoad(() => api.classSubjects.list(), []);
  const [classSubjectId, setClassSubjectId] = useState(params.get('subject') ?? '');
  const [assessment, setAssessment] = useState('');
  const [savedTitle, setSavedTitle] = useState('');

  useEffect(() => {
    if (!classSubjectId && classSubjects.data?.length) {
      setClassSubjectId(String(classSubjects.data[0].id));
    }
  }, [classSubjects.data, classSubjectId]);

  const assessments = useLoad(
    () => (classSubjectId ? api.grades.assessments(Number(classSubjectId)) : Promise.resolve<Assessment[]>([])),
    [classSubjectId]
  );

  // Clearing every mark deletes the assessment, so the selection can outlive it.
  useEffect(() => {
    if (assessments.data && assessment && assessment !== NEW_ASSESSMENT && !assessments.data.some((item) => item.title === assessment)) {
      setAssessment('');
    }
  }, [assessments.data, assessment]);

  return (
    <>
      <PageHeader title="العلامات" subtitle="أدخل علامات الطلاب لكل تقييم" />
      {classSubjects.error && <ErrorNote message={classSubjects.error} />}
      {assessments.error && <ErrorNote message={assessments.error} />}
      <div className="toolbar">
        <Field label="الصف والمادة">
          <select
            value={classSubjectId}
            onChange={(event) => {
              setClassSubjectId(event.target.value);
              setAssessment('');
            }}
          >
            {classSubjects.data?.map((classSubject) => (
              <option key={classSubject.id} value={classSubject.id}>
                {isolate(classSubject.classRoomName)} - {isolate(classSubject.subjectName)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="التقييم">
          <select value={assessment} onChange={(event) => setAssessment(event.target.value)}>
            <option value="">اختر تقييماً</option>
            {assessments.data?.map((item) => (
              <option key={item.title} value={item.title}>{isolate(item.title)}</option>
            ))}
            <option value={NEW_ASSESSMENT}>+ تقييم جديد</option>
          </select>
        </Field>
      </div>

      {classSubjects.data?.length === 0 && <Empty>لا توجد مواد مسندة.</Empty>}
      {classSubjectId && !assessment && classSubjects.data && classSubjects.data.length > 0 && (
        <Empty>اختر تقييماً لعرض العلامات، أو أنشئ تقييماً جديداً.</Empty>
      )}
      {classSubjectId && assessment && (
        <Sheet
          key={`${classSubjectId}-${assessment}`}
          classSubjectId={Number(classSubjectId)}
          title={assessment === NEW_ASSESSMENT ? null : assessment}
          taken={assessments.data?.map((item) => item.title) ?? []}
          justCreated={assessment === savedTitle}
          onSaved={async (title) => {
            await assessments.reload();
            setSavedTitle(title);
            setAssessment(title);
          }}
        />
      )}
    </>
  );
}

function Sheet({
  classSubjectId,
  title,
  taken,
  justCreated,
  onSaved
}: {
  classSubjectId: number;
  title: string | null;
  taken: string[];
  justCreated: boolean;
  onSaved: (title: string) => Promise<void>;
}) {
  // A title nothing uses yet returns the class roster with empty scores.
  const sheet = useLoad(() => api.grades.sheet(classSubjectId, title ?? NEW_ASSESSMENT), [classSubjectId, title]);
  const [name, setName] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [date, setDate] = useState(todayIso());
  const [scores, setScores] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(justCreated);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sheet.data) {
      return;
    }
    setMaxScore(sheet.data.maxScore?.toString() ?? '');
    setDate(sheet.data.date ?? todayIso());
    setScores(Object.fromEntries(sheet.data.entries.map((entry) => [entry.studentId, entry.score?.toString() ?? ''])));
  }, [sheet.data]);

  const max = Number(maxScore);
  const entered = Object.values(scores).filter((score) => score !== '').map(Number);
  const average = entered.length > 0 && max > 0
    ? Math.round((entered.reduce((sum, score) => sum + score, 0) / entered.length / max) * 1000) / 10
    : null;

  function validate(finalTitle: string) {
    if (title === null && taken.some((item) => item.toLowerCase() === finalTitle.toLowerCase())) {
      return 'يوجد تقييم بهذا الاسم لهذه المادة. اختره من القائمة لتعديله.';
    }
    if (!(max >= 1 && max <= 1000)) {
      return 'يجب أن تكون العلامة القصوى بين 1 و 1000.';
    }
    return entered.some((score) => !(score >= 0 && score <= max)) ? `يجب أن تكون العلامات بين 0 و ${max}.` : '';
  }

  async function save() {
    const finalTitle = title ?? name.trim();
    const problem = validate(finalTitle);
    setError(problem);
    setSaved(false);
    if (problem) {
      return;
    }

    setBusy(true);
    try {
      await api.grades.save({
        classSubjectId,
        title: finalTitle,
        maxScore: max,
        date,
        entries: sheet.data!.entries.map(({ studentId }) => ({
          studentId,
          score: scores[studentId] ? Number(scores[studentId]) : null
        }))
      });
      await onSaved(finalTitle);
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
  if (!sheet.data || sheet.data.entries.length === 0) {
    return <Empty>لا يوجد طلاب في هذا الصف.</Empty>;
  }

  return (
    <form
      className="card flush"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="sheet-fields">
        {title === null && (
          <Field label="اسم التقييم">
            <input required maxLength={100} dir="auto" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        )}
        <Field label="العلامة القصوى">
          <input type="number" required min={1} max={1000} step="any" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
        </Field>
        <Field label="التاريخ">
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {average !== null && (
          <div className="sheet-average">
            <span>متوسط الصف</span>
            <strong>{average}%</strong>
          </div>
        )}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>الطالب</th>
              <th>العلامة</th>
            </tr>
          </thead>
          <tbody>
            {sheet.data.entries.map((entry) => (
              <tr key={entry.studentId}>
                <td className="strong" dir="auto">{entry.studentName}</td>
                <td>
                  <input
                    className="score-input"
                    type="number"
                    min={0}
                    max={maxScore || undefined}
                    step="any"
                    aria-label={`علامة ${entry.studentName}`}
                    value={scores[entry.studentId] ?? ''}
                    onChange={(event) => {
                      setSaved(false);
                      setScores({ ...scores, [entry.studentId]: event.target.value });
                    }}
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
        <span className="field-hint">الخانة الفارغة تعني عدم وجود علامة للطالب.</span>
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'جارٍ الحفظ…' : 'حفظ العلامات'}
        </button>
      </div>
    </form>
  );
}
