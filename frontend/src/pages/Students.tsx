import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, type ClassRoom, type Gender, type Student } from '../api';
import { useUser } from '../auth';
import { ConfirmDialog, Empty, ErrorNote, Field, FormDialog, Loading, PageHeader, useRecordDialogs } from '../components/ui';
import { GENDER_LABELS, blank, formatDate, isolate, todayIso, useLoad } from '../lib';

const PAGE_SIZE = 20;

export default function Students() {
  const isAdmin = useUser().role === 'Admin';
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [classId, setClassId] = useState('');
  const [page, setPage] = useState(1);
  const dialogs = useRecordDialogs<Student>();

  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const classes = useLoad(api.classes.list, []);
  const students = useLoad(
    () => api.students.list({ search: term, classRoomId: classId, page, pageSize: PAGE_SIZE }),
    [term, classId, page]
  );

  const total = students.data?.total ?? 0;
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  // Deleting the last row of the last page would otherwise strand the user on an empty page.
  useEffect(() => {
    if (students.data && page > pages) {
      setPage(pages);
    }
  }, [students.data, page, pages]);

  return (
    <>
      <PageHeader title="الطلاب" subtitle={students.data ? `${total} طالب` : undefined}>
        {isAdmin && (
          <button type="button" className="button primary" onClick={() => dialogs.setEditing('new')}>
            <Plus size={18} aria-hidden />
            إضافة طالب
          </button>
        )}
      </PageHeader>

      <div className="toolbar">
        <label className="search">
          <Search size={18} aria-hidden />
          <input
            type="search"
            placeholder="ابحث بالاسم أو البريد الإلكتروني"
            aria-label="بحث"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <select
          aria-label="تصفية حسب الصف"
          value={classId}
          onChange={(event) => {
            setClassId(event.target.value);
            setPage(1);
          }}
        >
          <option value="">كل الصفوف</option>
          {classes.data?.map((classRoom) => (
            <option key={classRoom.id} value={classRoom.id}>
              {isolate(classRoom.name)}
            </option>
          ))}
        </select>
      </div>

      {students.error && <ErrorNote message={students.error} />}
      {students.loading && !students.data && <Loading />}
      {students.data && (
        <section className="card flush">
          {students.data.items.length === 0 ? (
            <Empty>لا يوجد طلاب مطابقون.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>البريد الإلكتروني</th>
                    <th>الصف</th>
                    <th>الجنس</th>
                    <th>تاريخ الميلاد</th>
                    <th>ولي الأمر</th>
                    {isAdmin && <th><span className="sr-only">إجراءات</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {students.data.items.map((student) => (
                    <tr key={student.id}>
                      <td className="strong" dir="auto">{student.fullName}</td>
                      <td><bdi dir="ltr">{student.email}</bdi></td>
                      <td dir="auto">{student.classRoomName ?? '—'}</td>
                      <td>{GENDER_LABELS[student.gender]}</td>
                      <td>{formatDate(student.dateOfBirth)}</td>
                      <td>
                        <span dir="auto">{student.guardianName ?? '—'}</span>
                        {student.guardianPhone && <small><bdi dir="ltr">{student.guardianPhone}</bdi></small>}
                      </td>
                      {isAdmin && (
                        <td className="row-actions">
                          <button type="button" className="icon-button" aria-label={`تعديل ${student.fullName}`} onClick={() => dialogs.setEditing(student)}>
                            <Pencil size={16} aria-hidden />
                          </button>
                          <button type="button" className="icon-button danger" aria-label={`حذف ${student.fullName}`} onClick={() => dialogs.setDeleting(student)}>
                            <Trash2 size={16} aria-hidden />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {pages > 1 && (
        <nav className="pagination" aria-label="الصفحات">
          <button type="button" className="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>السابق</button>
          <span>صفحة {page} من {pages}</span>
          <button type="button" className="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>التالي</button>
        </nav>
      )}

      {dialogs.editing && (
        <StudentForm
          student={dialogs.editing === 'new' ? null : dialogs.editing}
          classes={classes.data ?? []}
          onClose={() => dialogs.setEditing(null)}
          onSaved={students.reload}
        />
      )}
      {dialogs.deleting && (
        <ConfirmDialog
          title="حذف طالب"
          message={<>سيُحذف الطالب <bdi>{dialogs.deleting.fullName}</bdi> وحسابه نهائياً. هل أنت متأكد؟</>}
          onClose={() => dialogs.setDeleting(null)}
          onConfirm={async () => {
            await api.students.remove(dialogs.deleting!.id);
            await students.reload();
          }}
        />
      )}
    </>
  );
}

function StudentForm({
  student,
  classes,
  onClose,
  onSaved
}: {
  student: Student | null;
  classes: ClassRoom[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    fullName: student?.fullName ?? '',
    email: student?.email ?? '',
    password: '',
    dateOfBirth: student?.dateOfBirth ?? '',
    gender: student?.gender ?? ('Male' as Gender),
    phone: student?.phone ?? '',
    guardianName: student?.guardianName ?? '',
    guardianPhone: student?.guardianPhone ?? '',
    address: student?.address ?? '',
    enrollmentDate: student?.enrollmentDate ?? todayIso(),
    classRoomId: student?.classRoomId?.toString() ?? ''
  });
  const update = (changes: Partial<typeof form>) => setForm({ ...form, ...changes });

  async function save() {
    const fields = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      phone: blank(form.phone),
      guardianName: blank(form.guardianName),
      guardianPhone: blank(form.guardianPhone),
      address: blank(form.address),
      enrollmentDate: form.enrollmentDate,
      classRoomId: form.classRoomId ? Number(form.classRoomId) : null
    };
    if (student) {
      await api.students.update(student.id, { ...fields, newPassword: blank(form.password) });
    } else {
      await api.students.create({ ...fields, password: form.password });
    }
    await onSaved();
  }

  return (
    <FormDialog title={student ? 'تعديل بيانات طالب' : 'إضافة طالب'} onClose={onClose} onSubmit={save}>
      <div className="form-grid">
        <Field label="الاسم الكامل">
          <input required maxLength={100} dir="auto" value={form.fullName} onChange={(e) => update({ fullName: e.target.value })} />
        </Field>
        <Field label="البريد الإلكتروني">
          <input type="email" required dir="ltr" value={form.email} onChange={(e) => update({ email: e.target.value })} />
        </Field>
        <Field label={student ? 'كلمة سر جديدة' : 'كلمة السر'} hint={student ? 'اتركها فارغة للإبقاء على الحالية.' : '6 أحرف على الأقل: حرف كبير وصغير ورقم ورمز.'}>
          <input type="password" required={!student} dir="ltr" autoComplete="new-password" value={form.password} onChange={(e) => update({ password: e.target.value })} />
        </Field>
        <Field label="الصف">
          <select value={form.classRoomId} onChange={(e) => update({ classRoomId: e.target.value })}>
            <option value="">بدون صف</option>
            {classes.map((classRoom) => (
              <option key={classRoom.id} value={classRoom.id}>{isolate(classRoom.name)}</option>
            ))}
          </select>
        </Field>
        <Field label="تاريخ الميلاد">
          <input type="date" required value={form.dateOfBirth} onChange={(e) => update({ dateOfBirth: e.target.value })} />
        </Field>
        <Field label="الجنس">
          <select value={form.gender} onChange={(e) => update({ gender: e.target.value as Gender })}>
            <option value="Male">{GENDER_LABELS.Male}</option>
            <option value="Female">{GENDER_LABELS.Female}</option>
          </select>
        </Field>
        <Field label="تاريخ التسجيل">
          <input type="date" required value={form.enrollmentDate} onChange={(e) => update({ enrollmentDate: e.target.value })} />
        </Field>
        <Field label="الهاتف">
          <input type="tel" maxLength={30} dir="ltr" value={form.phone} onChange={(e) => update({ phone: e.target.value })} />
        </Field>
        <Field label="اسم ولي الأمر">
          <input maxLength={100} dir="auto" value={form.guardianName} onChange={(e) => update({ guardianName: e.target.value })} />
        </Field>
        <Field label="هاتف ولي الأمر">
          <input type="tel" maxLength={30} dir="ltr" value={form.guardianPhone} onChange={(e) => update({ guardianPhone: e.target.value })} />
        </Field>
      </div>
      <Field label="العنوان">
        <input maxLength={250} dir="auto" value={form.address} onChange={(e) => update({ address: e.target.value })} />
      </Field>
    </FormDialog>
  );
}
