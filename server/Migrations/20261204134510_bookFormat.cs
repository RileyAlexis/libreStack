using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace libreStack.Migrations
{
    /// <inheritdoc />
    public partial class bookFormat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "is_cbz",
                table: "books");

            migrationBuilder.AddColumn<int>(
                name: "format",
                table: "books",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "format",
                table: "books");

            migrationBuilder.AddColumn<bool>(
                name: "is_cbz",
                table: "books",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }
    }
}
