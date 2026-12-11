import { useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, type ClassRoom, type ClassSubject, type Subject, type Teacher } from '../api';
import { useUser } from '../auth';
import { ConfirmDialog, Dialog, Empty, ErrorNote, Field, FormDialog, Loading, PageHeader, useRecordDialogs } from '../components/ui';
import { isolate, useLoad } from '../lib';

const noTeachers = () => Promise.resolve<Teacher[]>([]);
const noSubjects = () => Promise.resolve<Subject[]>([]);

export default function Classes() {
  const isAdmin = useUser().role === 'Admin';
  const classes = useLoad(api.classes.list, []);
  // The teacher list is admin-only; teachers never see the forms that need it.
  const teachers = useLoad(isAdmin ? api.teachers.list : noTeachers, [isAdmin]);
  const subjects = useLoad(isAdmin ? api.subjects.list : noSubjects, [isAdmin]);
  const dialogs = useRecordDialogs<ClassRoom>();
  const [assigning, setAssigning] = useState<ClassRoom | null>(null);

  return (
    <>
      <PageHeader title="الصفوف" subtitle={classes.data ? `${classes.data.length} صف` : undefined}>
        {isAdmin && (
          <button type="button" className="button primary" onClick={() => dialogs.setEditing('new')}>
            <Plus size={18} aria-hidden />
            إضافة صف
          </button>
        )}
      </PageHeader>

      {classes.error && <ErrorNote message={classes.error} />}
      {classes.loading && !classes.data && <Loading />}
      {classes.data && (
        <section className="card flush">
          {classes.data.length === 0 ? (
            <Empty>لا توجد صفوف بعد.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>الصف</th>
                    <th>المرحلة</th>
                    <th>السنة الدراسية</th>
                    <th>مربي الصف</th>
                    <th>الطلاب</th>
                    <th><span className="sr-only">إجراءات</span></th>
                  </tr>
                </thead>
                <tbody>
                  {classes.data.map((classRoom) => (
                    <tr key={classRoom.id}>
                      <td className="strong" dir="auto">{classRoom.name}</td>
                      <td>{classRoom.gradeLevel}</td>
                      <td><bdi dir="ltr">{classRoom.academicYear}</bdi></td>
                      <td dir="auto">{classRoom.homeroomTeacherName ?? '—'}</td>
                      <td>{classRoom.studentCount}</td>
                      <td className="row-actions">
                        <button type="button" className="icon-button" aria-label={`مواد ${classRoom.name}`} title="المواد والمعلمون" onClick={() => setAssigning(classRoom)}>
                          <BookOpen size={16} aria-hidden />
                        </button>
                        {isAdmin && (
                          <>
                            <button type="button" className="icon-button" aria-label={`تعديل ${classRoom.name}`} onClick={() => dialogs.setEditing(classRoom)}>
                              <Pencil size={16} aria-hidden />
                            </button>
                            <button type="button" className="icon-button danger" aria-label={`حذف ${classRoom.name}`} onClick={() => dialogs.setDeleting(classRoom)}>
                              <Trash2 size={16} aria-hidden />
                            </button>
                          </>
                        )}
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
        <ClassForm
          classRoom={dialogs.editing === 'new' ? null : dialogs.editing}
          teachers={teachers.data ?? []}
          onClose={() => dialogs.setEditing(null)}
          onSaved={classes.reload}
        />
      )}
      {dialogs.deleting && (
        <ConfirmDialog
          title="حذف صف"
          message={<>هل تريد حذف الصف <bdi>{dialogs.deleting.name}</bdi>؟</>}
          onClose={() => dialogs.setDeleting(null)}
          onConfirm={async () => {
            await api.classes.remove(dialogs.deleting!.id);
            await classes.reload();
          }}
        />
      )}
      {assigning && (
        <Assignments
          classRoom={assigning}
          isAdmin={isAdmin}
          subjects={subjects.data ?? []}
          teachers={teachers.data ?? []}
          onClose={() => setAssigning(null)}
        />
      )}
    </>
  );
}

function ClassForm({
  classRoom,
  teachers,
  onClose,
  onSaved
}: {
  classRoom: ClassRoom | null;
  teachers: Teacher[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: classRoom?.name ?? '',
    gradeLevel: classRoom?.gradeLevel.toString() ?? '1',
    academicYear: classRoom?.academicYear ?? '',
    homeroomTeacherId: classRoom?.homeroomTeacherId?.toString() ?? ''
  });
  const update = (changes: Partial<typeof form>) => setForm({ ...form, ...changes });

  async function save() {
    const fields = {
      name: form.name.trim(),
      gradeLevel: Number(form.gradeLevel),
      academicYear: form.academicYear.trim(),
      homeroomTeacherId: form.homeroomTeacherId ? Number(form.homeroomTeacherId) : null
    };
    if (classRoom) {
      await api.classes.update(classRoom.id, fields);
    } else {
      await api.classes.create(fields);
    }
    await onSaved();
  }

  return (
    <FormDialog title={classRoom ? 'تعديل صف' : 'إضافة صف'} onClose={onClose} onSubmit={save}>
      <div className="form-grid">
        <Field label="اسم الصف">
          <input required maxLength={50} dir="auto" value={form.name} onChange={(e) => update({ name: e.target.value })} />
        </Field>
        <Field label="المرحلة">
          <input type="number" required min={1} max={12} value={form.gradeLevel} onChange={(e) => update({ gradeLevel: e.target.value })} />
        </Field>
        <Field label="السنة الدراسية" hint="مثال: 2026/2027">
          <input required dir="ltr" pattern="\d{4}/\d{4}" value={form.academicYear} onChange={(e) => update({ academicYear: e.target.value })} />
        </Field>
        <Field label="مربي الصف">
          <select value={form.homeroomTeacherId} onChange={(e) => update({ homeroomTeacherId: e.target.value })}>
            <option value="">بدون</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>
            ))}
          </select>
        </Field>
      </div>
    </FormDialog>
  );
}

function Assignments({
  classRoom,
  isAdmin,
  subjects,
  teachers,
  onClose
}: {
  classRoom: ClassRoom;
  isAdmin: boolean;
  subjects: Subject[];
  teachers: Teacher[];
  onClose: () => void;
}) {
  const assignments = useLoad(() => api.classSubjects.list(classRoom.id), [classRoom.id]);
  const dialogs = useRecordDialogs<ClassSubject>();

  return (
    <Dialog title={`مواد الصف ${isolate(classRoom.name)}`} onClose={onClose}>
      <div className="dialog-body">
        {assignments.error && <ErrorNote message={assignments.error} />}
        {assignments.loading && !assignments.data && <Loading />}
        {assignments.data && assignments.data.length === 0 && <Empty>لا توجد مواد لهذا الصف بعد.</Empty>}
        {assignments.data && assignments.data.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المادة</th>
                  <th>المعلم</th>
                  {isAdmin && <th><span className="sr-only">إجراءات</span></th>}
                </tr>
              </thead>
              <tbody>
                {assignments.data.map((assignment) => (
                  <tr key={assignment.id}>
                    <td dir="auto">{assignment.subjectName}</td>
                    <td dir="auto">{assignment.teacherName}</td>
                    {isAdmin && (
                      <td className="row-actions">
                        <button type="button" className="icon-button" aria-label={`تعديل ${assignment.subjectName}`} onClick={() => dialogs.setEditing(assignment)}>
                          <Pencil size={16} aria-hidden />
                        </button>
                        <button type="button" className="icon-button danger" aria-label={`حذف ${assignment.subjectName}`} onClick={() => dialogs.setDeleting(assignment)}>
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
        {isAdmin && (
          <button type="button" className="button" onClick={() => dialogs.setEditing('new')}>
            <Plus size={18} aria-hidden />
            إسناد مادة
          </button>
        )}

        {dialogs.editing && (
          <AssignmentForm
            classRoomId={classRoom.id}
            assignment={dialogs.editing === 'new' ? null : dialogs.editing}
            subjects={subjects}
            teachers={teachers}
            onClose={() => dialogs.setEditing(null)}
            onSaved={assignments.reload}
          />
        )}
        {dialogs.deleting && (
          <ConfirmDialog
            title="إلغاء إسناد مادة"
            message={<>هل تريد إزالة مادة <bdi>{dialogs.deleting.subjectName}</bdi> من هذا الصف؟</>}
            onClose={() => dialogs.setDeleting(null)}
            onConfirm={async () => {
              await api.classSubjects.remove(dialogs.deleting!.id);
              await assignments.reload();
            }}
          />
        )}
      </div>
    </Dialog>
  );
}

function AssignmentForm({
  classRoomId,
  assignment,
  subjects,
  teachers,
  onClose,
  onSaved
}: {
  classRoomId: number;
  assignment: ClassSubject | null;
  subjects: Subject[];
  teachers: Teacher[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [subjectId, setSubjectId] = useState(assignment?.subjectId.toString() ?? '');
  const [teacherId, setTeacherId] = useState(assignment?.teacherId.toString() ?? '');

  async function save() {
    const fields = { classRoomId, subjectId: Number(subjectId), teacherId: Number(teacherId) };
    if (assignment) {
      await api.classSubjects.update(assignment.id, fields);
    } else {
      await api.classSubjects.create(fields);
    }
    await onSaved();
  }

  return (
    <FormDialog title={assignment ? 'تعديل الإسناد' : 'إسناد مادة'} onClose={onClose} onSubmit={save}>
      <Field label="المادة">
        <select required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
          <option value="">اختر مادة</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.name}</option>
          ))}
        </select>
      </Field>
      <Field label="المعلم">
        <select required value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
          <option value="">اختر معلماً</option>
          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>
          ))}
        </select>
      </Field>
    </FormDialog>
  );
}
