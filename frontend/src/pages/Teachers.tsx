import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, type Teacher } from '../api';
import { ConfirmDialog, Empty, ErrorNote, Field, FormDialog, Loading, PageHeader, useRecordDialogs } from '../components/ui';
import { blank, formatDate, todayIso, useLoad } from '../lib';

export default function Teachers() {
  const teachers = useLoad(api.teachers.list, []);
  const dialogs = useRecordDialogs<Teacher>();

  return (
    <>
      <PageHeader title="المعلمون" subtitle={teachers.data ? `${teachers.data.length} معلم` : undefined}>
        <button type="button" className="button primary" onClick={() => dialogs.setEditing('new')}>
          <Plus size={18} aria-hidden />
          إضافة معلم
        </button>
      </PageHeader>

      {teachers.error && <ErrorNote message={teachers.error} />}
      {teachers.loading && !teachers.data && <Loading />}
      {teachers.data && (
        <section className="card flush">
          {teachers.data.length === 0 ? (
            <Empty>لا يوجد معلمون بعد.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>البريد الإلكتروني</th>
                    <th>التخصص</th>
                    <th>الهاتف</th>
                    <th>تاريخ التعيين</th>
                    <th><span className="sr-only">إجراءات</span></th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.data.map((teacher) => (
                    <tr key={teacher.id}>
                      <td className="strong" dir="auto">{teacher.fullName}</td>
                      <td><bdi dir="ltr">{teacher.email}</bdi></td>
                      <td dir="auto">{teacher.specialization ?? '—'}</td>
                      <td><bdi dir="ltr">{teacher.phone ?? '—'}</bdi></td>
                      <td>{formatDate(teacher.hireDate)}</td>
                      <td className="row-actions">
                        <button type="button" className="icon-button" aria-label={`تعديل ${teacher.fullName}`} onClick={() => dialogs.setEditing(teacher)}>
                          <Pencil size={16} aria-hidden />
                        </button>
                        <button type="button" className="icon-button danger" aria-label={`حذف ${teacher.fullName}`} onClick={() => dialogs.setDeleting(teacher)}>
                          <Trash2 size={16} aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {dialogs.editing && (
        <TeacherForm
          teacher={dialogs.editing === 'new' ? null : dialogs.editing}
          onClose={() => dialogs.setEditing(null)}
          onSaved={teachers.reload}
        />
      )}
      {dialogs.deleting && (
        <ConfirmDialog
          title="حذف معلم"
          message={<>سيُحذف المعلم <bdi>{dialogs.deleting.fullName}</bdi> وحسابه نهائياً. هل أنت متأكد؟</>}
          onClose={() => dialogs.setDeleting(null)}
          onConfirm={async () => {
            await api.teachers.remove(dialogs.deleting!.id);
            await teachers.reload();
          }}
        />
      )}
    </>
  );
}

function TeacherForm({ teacher, onClose, onSaved }: { teacher: Teacher | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState({
    fullName: teacher?.fullName ?? '',
    email: teacher?.email ?? '',
    password: '',
    phone: teacher?.phone ?? '',
    specialization: teacher?.specialization ?? '',
    hireDate: teacher?.hireDate ?? todayIso()
  });
  const update = (changes: Partial<typeof form>) => setForm({ ...form, ...changes });

  async function save() {
    const fields = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: blank(form.phone),
      specialization: blank(form.specialization),
      hireDate: form.hireDate
    };
    if (teacher) {
      await api.teachers.update(teacher.id, { ...fields, newPassword: blank(form.password) });
    } else {
      await api.teachers.create({ ...fields, password: form.password });
    }
    await onSaved();
  }

  return (
    <FormDialog title={teacher ? 'تعديل بيانات معلم' : 'إضافة معلم'} onClose={onClose} onSubmit={save}>
      <div className="form-grid">
        <Field label="الاسم الكامل">
          <input required maxLength={100} dir="auto" value={form.fullName} onChange={(e) => update({ fullName: e.target.value })} />
        </Field>
        <Field label="البريد الإلكتروني">
          <input type="email" required dir="ltr" value={form.email} onChange={(e) => update({ email: e.target.value })} />
        </Field>
        <Field label={teacher ? 'كلمة سر جديدة' : 'كلمة السر'} hint={teacher ? 'اتركها فارغة للإبقاء على الحالية.' : '6 أحرف على الأقل: حرف كبير وصغير ورقم ورمز.'}>
          <input type="password" required={!teacher} dir="ltr" autoComplete="new-password" value={form.password} onChange={(e) => update({ password: e.target.value })} />
        </Field>
        <Field label="التخصص">
          <input maxLength={100} dir="auto" value={form.specialization} onChange={(e) => update({ specialization: e.target.value })} />
        </Field>
        <Field label="الهاتف">
          <input type="tel" maxLength={30} dir="ltr" value={form.phone} onChange={(e) => update({ phone: e.target.value })} />
        </Field>
        <Field label="تاريخ التعيين">
          <input type="date" required value={form.hireDate} onChange={(e) => update({ hireDate: e.target.value })} />
        </Field>
      </div>
    </FormDialog>
  );
}
