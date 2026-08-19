/*
ASP.NET Core Application Startup

  Configures the backend API:
  - Registers controllers
  - Configures SQLite through Entity Framework Core
  - Enables CORS for the frontend
  - Initializes the database
  - Maps API controller routes
*/

using Microsoft.EntityFrameworkCore;
using RaceToZero.Api.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

var databasePath = Path.Combine(builder.Environment.ContentRootPath, "racetozero.db");

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseSqlite($"Data Source={databasePath}");
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .WithOrigins("http://127.0.0.1:5500", "http://localhost:5500")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddOpenApi();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

    dbContext.Database.EnsureCreated();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// ignore
// app.UseHttpsRedirection();

app.UseCors("AllowFrontend");

app.UseAuthorization();

app.MapControllers();

app.Run();