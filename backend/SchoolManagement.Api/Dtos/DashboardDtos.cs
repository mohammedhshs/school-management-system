namespace SchoolManagement.Api.Dtos;

public record ClassSizeDto(string ClassName, int Students);

public record DailyAttendanceDto(DateOnly Date, double Rate);

public record AdminDashboardDto(
    int Students,
    int Teachers,
    int Classes,
    int Subjects,
    AttendanceCountsDto Today,
    IReadOnlyList<DailyAttendanceDto> RecentDays,
    IReadOnlyList<ClassSizeDto> ClassSizes);

public record TeacherAssignmentDto(int ClassSubjectId, int ClassRoomId, string ClassName, string SubjectName, int Students);

public record TeacherDashboardDto(int Classes, int Students, IReadOnlyList<TeacherAssignmentDto> Assignments);

public record StudentDashboardDto(
    string? ClassName,
    AttendanceCountsDto Attendance,
    double? AveragePercentage,
    IReadOnlyList<StudentGradeDto> RecentGrades);
