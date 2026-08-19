/*
    Scores API Controller

  Handles leaderboard-related API requests:
  - GET scores by difficulty
  - POST new score results
  - DELETE scores for testing/resetting
  - Exposes API endpoints

  This controller validates incoming score data and uses
  Entity Framework Core to read from and write to SQLite.
*/

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RaceToZero.Api.Data;
using RaceToZero.Api.Models;

namespace RaceToZero.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ScoresController : ControllerBase
{
    private readonly AppDbContext _context;

    public ScoresController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ScoreEntry>>> GetScores([FromQuery] string? difficulty)
    {
        var query = _context.Scores.AsQueryable();

        if (!string.IsNullOrWhiteSpace(difficulty))
        {
            var normalizedDifficulty = difficulty.Trim().ToLower();

            query = query.Where(score =>
                score.Difficulty.ToLower() == normalizedDifficulty);
        }

        var scores = await query
            .OrderBy(score => score.TotalErrorMs)
            .ThenBy(score => score.CreatedAt)
            .Take(10)
            .ToListAsync();

        return Ok(scores);
    }

    [HttpPost]
    public async Task<ActionResult<ScoreEntry>> CreateScore(CreateScoreRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.PlayerName))
        {
            return BadRequest("Player name is required.");
        }

        if (request.PlayerName.Length > 20)
        {
            return BadRequest("Player name must be 20 characters or fewer.");
        }

        if (request.TotalErrorMs < 0)
        {
            return BadRequest("Total error cannot be negative.");
        }

        if (string.IsNullOrWhiteSpace(request.Difficulty))
        {
            return BadRequest("Difficulty is required.");
        }

        var normalizedDifficulty = request.Difficulty.Trim().ToLower();
        var allowedDifficulties = new[] { "easy", "medium", "hard" };

        if (!allowedDifficulties.Contains(normalizedDifficulty))
        {
            return BadRequest("Difficulty must be easy, medium, or hard.");
        }

        var scoreEntry = new ScoreEntry
        {
            PlayerName = request.PlayerName.Trim(),
            TotalErrorMs = request.TotalErrorMs,
            Difficulty = normalizedDifficulty,
            CreatedAt = DateTime.UtcNow
        };

        _context.Scores.Add(scoreEntry);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetScores), new { id = scoreEntry.Id }, scoreEntry);
    }

    [HttpDelete]
    public async Task<IActionResult> ClearScores()
    {
        _context.Scores.RemoveRange(_context.Scores);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}

public class CreateScoreRequest
{
    public string PlayerName { get; set; } = string.Empty;

    public int TotalErrorMs { get; set; }

    public string Difficulty { get; set; } = string.Empty;
}