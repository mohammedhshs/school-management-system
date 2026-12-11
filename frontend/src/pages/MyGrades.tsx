import { api } from '../api';
import { useUser } from '../auth';
import { ErrorNote, Loading, PageHeader } from '../components/ui';
import { useLoad } from '../lib';
import { GradesTable } from './Dashboard';

export default function MyGrades() {
  const studentId = useUser().profileId!;
  const grades = useLoad(() => api.grades.forStudent(studentId), [studentId]);

  return (
    <>
      <PageHeader title="علاماتي" />
      {grades.error && <ErrorNote message={grades.error} />}
      {grades.loading && !grades.data && <Loading />}
      {grades.data && (
        <section className="card flush">
          <GradesTable grades={grades.data} />
        </section>
      )}
    </>
  );
}
