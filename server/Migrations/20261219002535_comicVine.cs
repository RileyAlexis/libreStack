using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace libreStack.Migrations
{
    /// <inheritdoc />
    public partial class comicVine : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "comic_vine_api_detail_url",
                table: "books",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "comic_vine_api_volume_url",
                table: "books",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "comic_vine_id",
                table: "books",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "comic_vine_last_updated",
                table: "books",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "comic_vine_resource_type",
                table: "books",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "comic_vine_site_detail_url",
                table: "books",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "comic_vine_site_volume_url",
                table: "books",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "comic_vine_volume_id",
                table: "books",
                type: "integer",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "comic_vine_api_detail_url",
                table: "books");

            migrationBuilder.DropColumn(
                name: "comic_vine_api_volume_url",
                table: "books");

            migrationBuilder.DropColumn(
                name: "comic_vine_id",
                table: "books");

            migrationBuilder.DropColumn(
                name: "comic_vine_last_updated",
                table: "books");

            migrationBuilder.DropColumn(
                name: "comic_vine_resource_type",
                table: "books");

            migrationBuilder.DropColumn(
                name: "comic_vine_site_detail_url",
                table: "books");

            migrationBuilder.DropColumn(
                name: "comic_vine_site_volume_url",
                table: "books");

            migrationBuilder.DropColumn(
                name: "comic_vine_volume_id",
                table: "books");
        }
    }
}
