/* Database Context
    - Provides Entity Framework Core access to the SQLite database
    The DbContext acts as a bridge between C# models and database tables
*/

using Microsoft.EntityFrameworkCore;
using RaceToZero.Api.Models;

namespace RaceToZero.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    //scores table inSQLite
    public DbSet<ScoreEntry> Scores { get; set; }
}