export type Role = 'Admin' | 'Teacher' | 'Student';
export type Gender = 'Male' | 'Female';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  profileId: number | null;
}

export interface Session {
  token: string;
  expiresAt: string;
  user: User;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Student {
  id: number;
  fullName: string;
  email: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  enrollmentDate: string;
  classRoomId: number | null;
  classRoomName: string | null;
}

export interface SaveStudent {
  fullName: string;
  email: string;
  password?: string;
  newPassword?: string | null;
  dateOfBirth: string;
  gender: Gender;
  phone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  enrollmentDate: string;
  classRoomId: number | null;
}

export interface Teacher {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  specialization: string | null;
  hireDate: string;
}

export interface SaveTeacher {
  fullName: string;
  email: string;
  password?: string;
  newPassword?: string | null;
  phone: string | null;
  specialization: string | null;
  hireDate: string;
}

export interface ClassRoom {
  id: number;
  name: string;
  gradeLevel: number;
  academicYear: string;
  homeroomTeacherId: number | null;
  homeroomTeacherName: string | null;
  studentCount: number;
}

export interface SaveClassRoom {
  name: string;
  gradeLevel: number;
  academicYear: string;
  homeroomTeacherId: number | null;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
}

export interface ClassSubject {
  id: number;
  classRoomId: number;
  classRoomName: string;
  subjectId: number;
  subjectName: string;
  teacherId: number;
  teacherName: string;
}

export interface SaveClassSubject {
  classRoomId: number;
  subjectId: number;
  teacherId: number;
}

export interface AttendanceCounts {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
  rate: number | null;
}

export interface AttendanceEntry {
  studentId: number;
  studentName: string;
  status: AttendanceStatus | null;
  note: string | null;
}

export interface AttendanceSheet {
  classRoomId: number;
  date: string;
  entries: AttendanceEntry[];
}

export interface SaveAttendance {
  classRoomId: number;
  date: string;
  entries: { studentId: number; status: AttendanceStatus; note: string | null }[];
}

export interface StudentAttendance {
  counts: AttendanceCounts;
  records: { date: string; status: AttendanceStatus; note: string | null }[];
}

export interface Assessment {
  title: string;
  maxScore: number;
  date: string;
}

export interface GradeSheet {
  classSubjectId: number;
  title: string;
  maxScore: number | null;
  date: string | null;
  entries: { studentId: number; studentName: string; score: number | null }[];
}

export interface SaveGradeSheet {
  classSubjectId: number;
  title: string;
  maxScore: number;
  date: string;
  entries: { studentId: number; score: number | null }[];
}

export interface StudentGrade {
  subjectName: string;
  title: string;
  score: number;
  maxScore: number;
  percentage: number;
  date: string;
}

export interface AdminDashboard {
  students: number;
  teachers: number;
  classes: number;
  subjects: number;
  today: AttendanceCounts;
  recentDays: { date: string; rate: number }[];
  classSizes: { className: string; students: number }[];
}

export interface TeacherDashboard {
  classes: number;
  students: number;
  assignments: {
    classSubjectId: number;
    classRoomId: number;
    className: string;
    subjectName: string;
    students: number;
  }[];
}

export interface StudentDashboard {
  className: string | null;
  attendance: AttendanceCounts;
  averagePercentage: number | null;
  recentGrades: StudentGrade[];
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const SESSION_KEY = 'school.session';
const SERVER_DOWN = 'تعذّر الوصول إلى الخادم. تأكد من تشغيل الـ API ثم حاول مرة أخرى.';

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const session = raw ? (JSON.parse(raw) as Session) : null;
    return session && new Date(session.expiresAt) > new Date() ? session : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null) {
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Without storage the session simply lasts until the page is reloaded.
  }
}

let onSessionExpired = () => {};

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

const MESSAGES: Record<string, string> = {
  'Invalid email or password.': 'البريد الإلكتروني أو كلمة السر غير صحيحة.',
  'Too many failed attempts. Try again in a few minutes.': 'محاولات فاشلة كثيرة. حاول مرة أخرى بعد بضع دقائق.',
  'A record with the same details already exists.': 'يوجد سجل بنفس البيانات.',
  "This record is linked to other data, so it can't be changed or deleted.":
    'هذا السجل مرتبط ببيانات أخرى، لذلك لا يمكن تعديله أو حذفه.',
  'Something went wrong.': 'حدث خطأ غير متوقع. حاول مرة أخرى.',
  "Attendance can't be recorded for a future date.": 'لا يمكن تسجيل الحضور لتاريخ مستقبلي.',
  'A student appears more than once.': 'أحد الطلاب مكرر في القائمة.',
  'Every student must belong to this class.': 'يجب أن يكون جميع الطلاب من هذا الصف.',
  'One or more validation errors occurred.': 'تأكد من صحة البيانات المدخلة.',
  'Incorrect password.': 'كلمة السر الحالية غير صحيحة.'
};

function translate(message: string): string {
  if (MESSAGES[message]) {
    return MESSAGES[message];
  }
  if (message.includes('is already taken')) {
    return 'هذا البريد الإلكتروني مستخدم من قبل.';
  }
  if (message.startsWith('Passwords must')) {
    return 'يجب أن تتكون كلمة السر من 6 أحرف على الأقل، وتحتوي على حرف إنجليزي كبير وحرف صغير ورقم ورمز.';
  }
  const scores = message.match(/^Scores must be between 0 and (.+)\.$/);
  return scores ? `يجب أن تكون العلامات بين 0 و ${scores[1]}.` : message;
}

async function readError(response: Response): Promise<ApiError> {
  try {
    const problem = (await response.json()) as { title?: string };
    return new ApiError(translate(problem.title ?? 'Something went wrong.'), response.status);
  } catch {
    // The dev proxy answers with plain text when the API isn't running.
    return new ApiError(SERVER_DOWN, response.status);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const session = loadSession();
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(session ? { Authorization: `Bearer ${session.token}` } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError(SERVER_DOWN, 0);
  }

  if (response.status === 401 && session) {
    onSessionExpired();
  }
  if (!response.ok) {
    throw await readError(response);
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const get = <T>(path: string) => request<T>('GET', path);
const post = <T = void>(path: string, body: unknown) => request<T>('POST', path, body);
const put = <T = void>(path: string, body: unknown) => request<T>('PUT', path, body);
const del = (path: string) => request<void>('DELETE', path);

function query(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const api = {
  auth: {
    login: (email: string, password: string) => post<Session>('/auth/login', { email, password }),
    changePassword: (currentPassword: string, newPassword: string) =>
      post('/auth/change-password', { currentPassword, newPassword })
  },
  dashboard: {
    admin: () => get<AdminDashboard>('/dashboard/admin'),
    teacher: () => get<TeacherDashboard>('/dashboard/teacher'),
    student: () => get<StudentDashboard>('/dashboard/student')
  },
  students: {
    list: (params: { search?: string; classRoomId?: string; page: number; pageSize: number }) =>
      get<Paged<Student>>(`/students${query(params)}`),
    create: (student: SaveStudent) => post('/students', student),
    update: (id: number, student: SaveStudent) => put(`/students/${id}`, student),
    remove: (id: number) => del(`/students/${id}`)
  },
  teachers: {
    list: () => get<Teacher[]>('/teachers'),
    create: (teacher: SaveTeacher) => post('/teachers', teacher),
    update: (id: number, teacher: SaveTeacher) => put(`/teachers/${id}`, teacher),
    remove: (id: number) => del(`/teachers/${id}`)
  },
  classes: {
    list: () => get<ClassRoom[]>('/classrooms'),
    create: (classRoom: SaveClassRoom) => post('/classrooms', classRoom),
    update: (id: number, classRoom: SaveClassRoom) => put(`/classrooms/${id}`, classRoom),
    remove: (id: number) => del(`/classrooms/${id}`)
  },
  subjects: {
    list: () => get<Subject[]>('/subjects'),
    create: (subject: Omit<Subject, 'id'>) => post('/subjects', subject),
    update: (id: number, subject: Omit<Subject, 'id'>) => put(`/subjects/${id}`, subject),
    remove: (id: number) => del(`/subjects/${id}`)
  },
  classSubjects: {
    list: (classRoomId?: number) => get<ClassSubject[]>(`/class-subjects${query({ classRoomId })}`),
    create: (classSubject: SaveClassSubject) => post('/class-subjects', classSubject),
    update: (id: number, classSubject: SaveClassSubject) => put(`/class-subjects/${id}`, classSubject),
    remove: (id: number) => del(`/class-subjects/${id}`)
  },
  attendance: {
    sheet: (classRoomId: number, date: string) =>
      get<AttendanceSheet>(`/attendance/sheet${query({ classRoomId, date })}`),
    save: (sheet: SaveAttendance) => put('/attendance/sheet', sheet),
    forStudent: (studentId: number) => get<StudentAttendance>(`/attendance/student/${studentId}`)
  },
  grades: {
    assessments: (classSubjectId: number) =>
      get<Assessment[]>(`/grades/assessments${query({ classSubjectId })}`),
    sheet: (classSubjectId: number, title: string) =>
      get<GradeSheet>(`/grades/sheet${query({ classSubjectId, title })}`),
    save: (sheet: SaveGradeSheet) => put('/grades/sheet', sheet),
    forStudent: (studentId: number) => get<StudentGrade[]>(`/grades/student/${studentId}`)
  }
};
