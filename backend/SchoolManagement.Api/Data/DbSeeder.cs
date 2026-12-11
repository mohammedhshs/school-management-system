using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Data;

public static class DbSeeder
{
    private const string DemoYear = "2026/2027";

    public static async Task SeedAsync(IServiceProvider services, IConfiguration config)
    {
        await using var scope = services.CreateAsyncScope();
        var provider = scope.ServiceProvider;
        var roles = provider.GetRequiredService<RoleManager<IdentityRole>>();
        var users = provider.GetRequiredService<UserManager<ApplicationUser>>();
        var accounts = provider.GetRequiredService<AccountService>();
        var db = provider.GetRequiredService<AppDbContext>();

        foreach (var role in Roles.All)
        {
            if (!await roles.RoleExistsAsync(role))
            {
                await roles.CreateAsync(new IdentityRole(role));
            }
        }

        var adminEmail = config["Seed:AdminEmail"];
        var adminPassword = config["Seed:AdminPassword"];
        if (!string.IsNullOrEmpty(adminEmail) && !string.IsNullOrEmpty(adminPassword)
            && await users.FindByEmailAsync(adminEmail) is null)
        {
            await accounts.CreateAsync("System Administrator", adminEmail, adminPassword, Roles.Admin);
        }

        var demoPassword = config["Seed:DemoPassword"];
        if (!string.IsNullOrEmpty(demoPassword) && !await db.Students.AnyAsync())
        {
            await SeedDemoDataAsync(db, accounts, demoPassword);
        }
    }

    private static async Task SeedDemoDataAsync(AppDbContext db, AccountService accounts, string password)
    {
        var random = new Random(42);
        var today = DateOnly.FromDateTime(DateTime.Today);

        (string Name, string Specialization)[] teacherNames =
        [
            ("Rana Haddad", "Mathematics"),
            ("Khaled Mansour", "Arabic"),
            ("Lina Odeh", "English"),
            ("Omar Nasser", "Science")
        ];

        var teachers = new List<Teacher>();
        for (var i = 0; i < teacherNames.Length; i++)
        {
            var user = await accounts.CreateAsync(teacherNames[i].Name, $"teacher{i + 1}@school.local", password, Roles.Teacher);
            teachers.Add(new Teacher
            {
                UserId = user.Id,
                Phone = $"+96279000{i + 1:D4}",
                Specialization = teacherNames[i].Specialization,
                HireDate = today.AddYears(-(i + 2))
            });
        }
        db.Teachers.AddRange(teachers);

        Subject[] subjects =
        [
            new() { Name = "Mathematics", Code = "MATH" },
            new() { Name = "Arabic", Code = "ARAB" },
            new() { Name = "English", Code = "ENG" },
            new() { Name = "Science", Code = "SCI" }
        ];
        db.Subjects.AddRange(subjects);

        ClassRoom[] classes =
        [
            new() { Name = "7-A", GradeLevel = 7, AcademicYear = DemoYear, HomeroomTeacher = teachers[0] },
            new() { Name = "7-B", GradeLevel = 7, AcademicYear = DemoYear, HomeroomTeacher = teachers[1] },
            new() { Name = "8-A", GradeLevel = 8, AcademicYear = DemoYear, HomeroomTeacher = teachers[2] }
        ];
        db.ClassRooms.AddRange(classes);
        await db.SaveChangesAsync();

        var classSubjects = classes
            .SelectMany(c => subjects.Select((s, i) => new ClassSubject { ClassRoom = c, Subject = s, Teacher = teachers[i] }))
            .ToList();
        db.ClassSubjects.AddRange(classSubjects);

        string[] firstNames = ["Ahmad", "Sara", "Yazan", "Noor", "Zaid", "Layan", "Hamza", "Dana", "Tareq", "Mira", "Faris", "Jana"];
        string[] lastNames = ["Khalil", "Saleh", "Qasem", "Hamdan", "Ali", "Shami"];
        const int studentsPerClass = 6;

        var students = new List<Student>();
        for (var i = 0; i < classes.Length * studentsPerClass; i++)
        {
            var name = $"{firstNames[i % firstNames.Length]} {lastNames[i % lastNames.Length]}";
            var user = await accounts.CreateAsync(name, $"student{i + 1}@school.local", password, Roles.Student);
            students.Add(new Student
            {
                UserId = user.Id,
                DateOfBirth = new DateOnly(2013, 1, 1).AddDays(random.Next(700)),
                Gender = i % 2 == 0 ? Gender.Male : Gender.Female,
                GuardianName = $"Guardian of {name}",
                GuardianPhone = $"+96278000{i + 1:D4}",
                EnrollmentDate = today.AddYears(-1),
                ClassRoom = classes[i / studentsPerClass]
            });
        }
        db.Students.AddRange(students);
        await db.SaveChangesAsync();

        // Jordanian school week: Sunday to Thursday.
        var schoolDays = Enumerable.Range(0, 21)
            .Select(i => today.AddDays(-i))
            .Where(d => d.DayOfWeek is not (DayOfWeek.Friday or DayOfWeek.Saturday))
            .Take(10);

        foreach (var day in schoolDays)
        {
            db.AttendanceRecords.AddRange(students.Select(s => new AttendanceRecord
            {
                Student = s,
                ClassRoomId = s.ClassRoomId!.Value,
                Date = day,
                Status = random.Next(100) switch
                {
                    < 85 => AttendanceStatus.Present,
                    < 92 => AttendanceStatus.Late,
                    < 97 => AttendanceStatus.Absent,
                    _ => AttendanceStatus.Excused
                }
            }));
        }

        (string Title, decimal MaxScore, int DaysAgo)[] assessments = [("Quiz 1", 20, 14), ("First Exam", 30, 5)];
        foreach (var classSubject in classSubjects)
        {
            var classStudents = students.Where(s => s.ClassRoomId == classSubject.ClassRoomId);
            foreach (var (title, maxScore, daysAgo) in assessments)
            {
                db.Grades.AddRange(classStudents.Select(s => new Grade
                {
                    Student = s,
                    ClassSubject = classSubject,
                    Title = title,
                    MaxScore = maxScore,
                    Score = Math.Round(maxScore * (decimal)(0.55 + random.NextDouble() * 0.45)),
                    Date = today.AddDays(-daysAgo)
                }));
            }
        }

        await db.SaveChangesAsync();
    }
}
