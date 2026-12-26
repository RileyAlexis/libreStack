using Librestack.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Librestack.Database;

public class LibrestackDbContext : IdentityDbContext<ApplicationUserModel>
{
    public LibrestackDbContext(DbContextOptions<LibrestackDbContext> options) : base(options) { }

    public DbSet<Library> Libraries { get; set; }
    public DbSet<Book> Books { get; set; }
    public DbSet<BookTag> BookTags { get; set; }
    public DbSet<ReadingProgress> ReadingProgress { get; set; }
    public DbSet<BookmarkModel> Bookmarks { get; set; }
    public DbSet<LibreStackConfig> LibreStackConfig { get; set; }
    public DbSet<RefreshToken> RefreshTokens { get; set; }
    public DbSet<UserSettings> UserSettings { get; set; }
    public DbSet<Series> Series { get; set; }
    public DbSet<Collections> Collections { get; set; }
    public DbSet<ParseErrorModel> ParseErrors { get; set; }
    public DbSet<BookShare> BookShares { get; set; }
    public DbSet<PasswordResetCode> PasswordResetCodes { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<ApplicationUserModel>()
            .Property(u => u.IsActive)
            .HasDefaultValue(true);

        modelBuilder.Entity<Book>()
            .HasMany(lib => lib.BookTags)
            .WithMany(tag => tag.Books)
            .UsingEntity<Dictionary<string, object>>(
                "applied_book_tags",
                j => j
                    .HasOne<BookTag>()
                    .WithMany()
                    .HasForeignKey("tag_id"),
                j => j
                    .HasOne<Book>()
                    .WithMany()
                    .HasForeignKey("book_id"),
                j =>
                {
                    j.ToTable("applied_book_tags");
                    j.HasKey("book_id", "tag_id");
                });

        modelBuilder.Entity<Book>()
            .HasMany(lib => lib.Collections)
            .WithMany(collection => collection.Books)
            .UsingEntity<Dictionary<string, object>>(
                "applied_collections", // this is what Set<>() looks up
                j => j
                    .HasOne<Collections>()
                    .WithMany()
                    .HasForeignKey("collection_id"),
                j => j
                    .HasOne<Book>()
                    .WithMany()
                    .HasForeignKey("book_id"),
                j =>
                {
                    j.ToTable("applied_collections");
                    j.HasKey("book_id", "collection_id");
                    j.IndexerProperty<int?>("rank");
                }
            );

        modelBuilder.Entity<Book>()
            .HasOne(l => l.User)
            .WithMany()
            .HasForeignKey(l => l.UserId);

        modelBuilder.Entity<Book>()
            .HasOne(l => l.Series)
            .WithMany(b => b.Books)
            .HasForeignKey(f => f.SeriesId)
            .IsRequired(false);

        modelBuilder.Entity<Book>()
        .Property(b => b.Format)
        .HasConversion<string>();

        modelBuilder.Entity<Series>()
            .HasIndex(s => new { s.UserId, s.SeriesTitle })
            .IsUnique();

        modelBuilder.Entity<Library>()
            .HasMany(lib => lib.Books)
            .WithMany(book => book.Libraries)
            .UsingEntity<Dictionary<string, object>>(
                "library_books",
                joinTable => joinTable
                    .HasOne<Book>()
                    .WithMany()
                    .HasForeignKey("book_id"),
                joinTable => joinTable
                    .HasOne<Library>()
                    .WithMany()
                    .HasForeignKey("library_id"),
                joinTable =>
                {
                    joinTable.ToTable("library_books");
                    joinTable.HasKey("book_id", "library_id");
                }
            );

        modelBuilder.Entity<UserSettings>()
            .HasIndex(s => s.UserId)
            .IsUnique();

        modelBuilder.Entity<UserSettings>()
            .HasOne(s => s.User)
            .WithOne()
            .HasForeignKey<UserSettings>(s => s.UserId);

        modelBuilder.Entity<BookShare>(e =>
        {
            e.HasOne(s => s.Book).WithMany(b => b.Shared)
                .HasForeignKey(s => s.BookId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(s => s.UserFrom).WithMany()
                .HasForeignKey(s => s.UserIdFrom).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.UserTo).WithMany()
                .HasForeignKey(s => s.UserIdTo).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(s => new { s.BookId, s.UserIdTo }).IsUnique();
        });

    }
}