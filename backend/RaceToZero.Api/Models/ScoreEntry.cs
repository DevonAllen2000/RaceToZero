/*
  ScoreEntry Model

  Entity Framework Core uses this model to create and query
  score records in the SQLite database.
*/

namespace RaceToZero.Api.Models;

public class ScoreEntry
{
    public int Id { get; set; }

    public string PlayerName { get; set; } = string.Empty;

    public int TotalErrorMs { get; set; }

    public string Difficulty { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}