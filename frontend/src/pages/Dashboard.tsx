import { Link } from 'react-router-dom';
import { api, type AttendanceCounts, type StudentGrade } from '../api';
import { useUser } from '../auth';
import { AttendanceChart, ClassSizeChart } from '../components/Charts';
import { Empty, ErrorNote, Loading, PageHeader, Stat } from '../components/ui';
import { formatDate, isolate, useLoad } from '../lib';

export default function Dashboard() {
  const user = useUser();
  if (user.role === 'Admin') {
    return <AdminDashboard name={user.fullName} />;
  }
  return user.role === 'Teacher' ? <TeacherDashboard name={user.fullName} /> : <StudentDashboard name={user.fullName} />;
}

function Welcome({ name, subtitle }: { name: string; subtitle: string }) {
  return <PageHeader title={`أهلاً، ${name}`} subtitle={subtitle} />;
}

function TodayAttendance({ today }: { today: AttendanceCounts }) {
  if (today.total === 0) {
    return <Empty>لم يُسجَّل حضور لهذا اليوم بعد.</Empty>;
  }
  return (
    <div className="today">
      <strong className="stat-value">{today.rate}%</strong>
      <dl>
        <div><dt>حاضر</dt><dd>{today.present}</dd></div>
        <div><dt>متأخر</dt><dd>{today.late}</dd></div>
        <div><dt>غائب</dt><dd>{today.absent}</dd></div>
        <div><dt>بعذر</dt><dd>{today.excused}</dd></div>
      </dl>
    </div>
  );
}

function AdminDashboard({ name }: { name: string }) {
  const { data, error, loading } = useLoad(api.dashboard.admin, []);

  return (
    <>
      <Welcome name={name} subtitle="نظرة عامة على المدرسة" />
      {error && <ErrorNote message={error} />}
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="stats">
            <Stat label="الطلاب" value={data.students} />
            <Stat label="المعلمون" value={data.teachers} />
            <Stat label="الصفوف" value={data.classes} />
            <Stat label="المواد" value={data.subjects} />
          </div>
          <div className="dashboard-grid">
            <section className="card wide">
              <h2>نسبة الحضور في آخر أيام الدوام</h2>
              {data.recentDays.length > 0 ? <AttendanceChart days={data.recentDays} /> : <Empty>لا توجد سجلات حضور بعد.</Empty>}
            </section>
            <section className="card">
              <h2>حضور اليوم</h2>
              <TodayAttendance today={data.today} />
            </section>
            <section className="card">
              <h2>عدد الطلاب في كل صف</h2>
              {data.classSizes.length > 0 ? <ClassSizeChart classes={data.classSizes} /> : <Empty>لا توجد صفوف بعد.</Empty>}
            </section>
          </div>
        </>
      )}
    </>
  );
}

function TeacherDashboard({ name }: { name: string }) {
  const { data, error, loading } = useLoad(api.dashboard.teacher, []);

  return (
    <>
      <Welcome name={name} subtitle="صفوفك وموادك" />
      {error && <ErrorNote message={error} />}
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="stats">
            <Stat label="صفوفي" value={data.classes} />
            <Stat label="طلابي" value={data.students} />
            <Stat label="المواد التي أدرّسها" value={data.assignments.length} />
          </div>
          <section className="card">
            <h2>موادي</h2>
            {data.assignments.length === 0 ? (
              <Empty>لم تُسند إليك أي مادة بعد.</Empty>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>الصف</th>
                      <th>المادة</th>
                      <th>الطلاب</th>
                      <th><span className="sr-only">إجراءات</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.assignments.map((assignment) => (
                      <tr key={assignment.classSubjectId}>
                        <td dir="auto">{assignment.className}</td>
                        <td dir="auto">{assignment.subjectName}</td>
                        <td>{assignment.students}</td>
                        <td className="row-actions">
                          <Link to={`/attendance?class=${assignment.classRoomId}`}>الحضور</Link>
                          <Link to={`/grades?subject=${assignment.classSubjectId}`}>العلامات</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}

function StudentDashboard({ name }: { name: string }) {
  const { data, error, loading } = useLoad(api.dashboard.student, []);

  return (
    <>
      <Welcome name={name} subtitle={data?.className ? `صف ${isolate(data.className)}` : 'ملخص حضورك وعلاماتك'} />
      {error && <ErrorNote message={error} />}
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="stats">
            <Stat label="نسبة الحضور" value={data.attendance.rate === null ? '—' : `${data.attendance.rate}%`} />
            <Stat label="المعدل" value={data.averagePercentage === null ? '—' : `${data.averagePercentage}%`} />
            <Stat label="أيام الغياب" value={data.attendance.absent} />
            <Stat label="مرات التأخر" value={data.attendance.late} />
          </div>
          <section className="card">
            <div className="card-heading">
              <h2>آخر العلامات</h2>
              <Link to="/my-grades">كل العلامات</Link>
            </div>
            <GradesTable grades={data.recentGrades} />
          </section>
        </>
      )}
    </>
  );
}

export function GradesTable({ grades }: { grades: StudentGrade[] }) {
  if (grades.length === 0) {
    return <Empty>لا توجد علامات بعد.</Empty>;
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>المادة</th>
            <th>التقييم</th>
            <th>العلامة</th>
            <th>النسبة</th>
            <th>التاريخ</th>
          </tr>
        </thead>
        <tbody>
          {grades.map((grade) => (
            <tr key={`${grade.subjectName}-${grade.title}`}>
              <td dir="auto">{grade.subjectName}</td>
              <td dir="auto">{grade.title}</td>
              <td><bdi dir="ltr">{grade.score} / {grade.maxScore}</bdi></td>
              <td>{grade.percentage}%</td>
              <td>{formatDate(grade.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
