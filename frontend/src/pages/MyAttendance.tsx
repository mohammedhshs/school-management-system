import { api } from '../api';
import { useUser } from '../auth';
import { Empty, ErrorNote, Loading, PageHeader, Stat } from '../components/ui';
import { STATUS_LABELS, formatDate, useLoad } from '../lib';

export default function MyAttendance() {
  const studentId = useUser().profileId!;
  const attendance = useLoad(() => api.attendance.forStudent(studentId), [studentId]);
  const data = attendance.data;

  return (
    <>
      <PageHeader title="حضوري" />
      {attendance.error && <ErrorNote message={attendance.error} />}
      {attendance.loading && !data && <Loading />}
      {data && (
        <>
          <div className="stats">
            <Stat label="نسبة الحضور" value={data.counts.rate === null ? '—' : `${data.counts.rate}%`} />
            <Stat label="حاضر" value={data.counts.present} />
            <Stat label="متأخر" value={data.counts.late} />
            <Stat label="غائب" value={data.counts.absent} />
            <Stat label="بعذر" value={data.counts.excused} />
          </div>
          <section className="card flush">
            {data.records.length === 0 ? (
              <Empty>لا توجد سجلات حضور بعد.</Empty>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>التاريخ</th>
                      <th>الحالة</th>
                      <th>ملاحظة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.records.map((record) => (
                      <tr key={record.date}>
                        <td>{formatDate(record.date)}</td>
                        <td>
                          <span className={`badge ${record.status.toLowerCase()}`}>{STATUS_LABELS[record.status]}</span>
                        </td>
                        <td dir="auto">{record.note ?? '—'}</td>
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
