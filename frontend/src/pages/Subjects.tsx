import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, type Subject } from '../api';
import { ConfirmDialog, Empty, ErrorNote, Field, FormDialog, Loading, PageHeader, useRecordDialogs } from '../components/ui';
import { useLoad } from '../lib';

export default function Subjects() {
  const subjects = useLoad(api.subjects.list, []);
  const dialogs = useRecordDialogs<Subject>();

  return (
    <>
      <PageHeader title="المواد">
        <button type="button" className="button primary" onClick={() => dialogs.setEditing('new')}>
          <Plus size={18} aria-hidden />
          إضافة مادة
        </button>
      </PageHeader>

      {subjects.error && <ErrorNote message={subjects.error} />}
      {subjects.loading && !subjects.data && <Loading />}
      {subjects.data && (
        <section className="card flush">
          {subjects.data.length === 0 ? (
            <Empty>لا توجد مواد بعد.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>المادة</th>
                    <th>الرمز</th>
                    <th><span className="sr-only">إجراءات</span></th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.data.map((subject) => (
                    <tr key={subject.id}>
                      <td className="strong" dir="auto">{subject.name}</td>
                      <td><bdi dir="ltr">{subject.code}</bdi></td>
                      <td className="row-actions">
                        <button type="button" className="icon-button" aria-label={`تعديل ${subject.name}`} onClick={() => dialogs.setEditing(subject)}>
                          <Pencil size={16} aria-hidden />
                        </button>
                        <button type="button" className="icon-button danger" aria-label={`حذف ${subject.name}`} onClick={() => dialogs.setDeleting(subject)}>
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
        <SubjectForm
          subject={dialogs.editing === 'new' ? null : dialogs.editing}
          onClose={() => dialogs.setEditing(null)}
          onSaved={subjects.reload}
        />
      )}
      {dialogs.deleting && (
        <ConfirmDialog
          title="حذف مادة"
          message={<>هل تريد حذف مادة <bdi>{dialogs.deleting.name}</bdi>؟</>}
          onClose={() => dialogs.setDeleting(null)}
          onConfirm={async () => {
            await api.subjects.remove(dialogs.deleting!.id);
            await subjects.reload();
          }}
        />
      )}
    </>
  );
}

function SubjectForm({ subject, onClose, onSaved }: { subject: Subject | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(subject?.name ?? '');
  const [code, setCode] = useState(subject?.code ?? '');

  async function save() {
    const fields = { name: name.trim(), code: code.trim() };
    if (subject) {
      await api.subjects.update(subject.id, fields);
    } else {
      await api.subjects.create(fields);
    }
    await onSaved();
  }

  return (
    <FormDialog title={subject ? 'تعديل مادة' : 'إضافة مادة'} onClose={onClose} onSubmit={save}>
      <Field label="اسم المادة">
        <input required maxLength={100} dir="auto" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="الرمز" hint="رمز قصير، مثل MATH.">
        <input required maxLength={20} dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
    </FormDialog>
  );
}
