using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<Student> Students => Set<Student>();
    public DbSet<Teacher> Teachers => Set<Teacher>();
    public DbSet<ClassRoom> ClassRooms => Set<ClassRoom>();
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<ClassSubject> ClassSubjects => Set<ClassSubject>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
    public DbSet<Grade> Grades => Set<Grade>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ApplicationUser>(e => e.Property(u => u.FullName).HasMaxLength(100).IsRequired());

        builder.Entity<Student>(e =>
        {
            e.HasIndex(s => s.UserId).IsUnique();
            e.Property(s => s.Gender).HasConversion<string>().HasMaxLength(10);
            e.Property(s => s.Phone).HasMaxLength(30);
            e.Property(s => s.GuardianName).HasMaxLength(100);
            e.Property(s => s.GuardianPhone).HasMaxLength(30);
            e.Property(s => s.Address).HasMaxLength(250);
            e.HasOne(s => s.User).WithOne().HasForeignKey<Student>(s => s.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.ClassRoom).WithMany(c => c.Students).HasForeignKey(s => s.ClassRoomId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Teacher>(e =>
        {
            e.HasIndex(t => t.UserId).IsUnique();
            e.Property(t => t.Phone).HasMaxLength(30);
            e.Property(t => t.Specialization).HasMaxLength(100);
            e.HasOne(t => t.User).WithOne().HasForeignKey<Teacher>(t => t.UserId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ClassRoom>(e =>
        {
            e.HasIndex(c => new { c.Name, c.AcademicYear }).IsUnique();
            e.Property(c => c.Name).HasMaxLength(50).IsRequired();
            e.Property(c => c.AcademicYear).HasMaxLength(9).IsRequired();
            e.HasOne(c => c.HomeroomTeacher).WithMany().HasForeignKey(c => c.HomeroomTeacherId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Subject>(e =>
        {
            e.HasIndex(s => s.Code).IsUnique();
            e.Property(s => s.Name).HasMaxLength(100).IsRequired();
            e.Property(s => s.Code).HasMaxLength(20).IsRequired();
        });

        builder.Entity<ClassSubject>(e =>
        {
            e.HasIndex(cs => new { cs.ClassRoomId, cs.SubjectId }).IsUnique();
            e.HasOne(cs => cs.ClassRoom).WithMany(c => c.ClassSubjects).HasForeignKey(cs => cs.ClassRoomId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(cs => cs.Subject).WithMany().HasForeignKey(cs => cs.SubjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(cs => cs.Teacher).WithMany(t => t.ClassSubjects).HasForeignKey(cs => cs.TeacherId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<AttendanceRecord>(e =>
        {
            e.HasIndex(a => new { a.StudentId, a.Date }).IsUnique();
            e.HasIndex(a => new { a.ClassRoomId, a.Date });
            e.Property(a => a.Status).HasConversion<string>().HasMaxLength(10);
            e.Property(a => a.Note).HasMaxLength(250);
            e.HasOne(a => a.Student).WithMany(s => s.AttendanceRecords).HasForeignKey(a => a.StudentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(a => a.ClassRoom).WithMany().HasForeignKey(a => a.ClassRoomId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Grade>(e =>
        {
            e.HasIndex(g => new { g.StudentId, g.ClassSubjectId, g.Title }).IsUnique();
            e.Property(g => g.Title).HasMaxLength(100).IsRequired();
            e.Property(g => g.Score).HasPrecision(6, 2);
            e.Property(g => g.MaxScore).HasPrecision(6, 2);
            e.ToTable(t => t.HasCheckConstraint("CK_Grades_Score", "[Score] >= 0 AND [Score] <= [MaxScore]"));
            e.HasOne(g => g.Student).WithMany(s => s.Grades).HasForeignKey(g => g.StudentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(g => g.ClassSubject).WithMany(cs => cs.Grades).HasForeignKey(g => g.ClassSubjectId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
