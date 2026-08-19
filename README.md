# RaceToZero

RaceToZero is a full-stack timing game where players attempt to stop a series of countdown timers as close to zero as possible.

Each click is scored based on its distance from zero, and the errors from all targets are added together to determine the player's final score. Lower scores are better.

The frontend is built with JavaScript, HTML, and CSS. The backend uses C# with an ASP.NET Core Web API, Entity Framework Core, and SQLite to store and retrieve leaderboard scores.

## Running Locally

### Requirements

- .NET SDK
- A modern web browser
- Python (optional, for serving the frontend)

### 1. Clone the repository

```bash
git clone https://github.com/DevonAllen2000/RaceToZero.git
cd RaceToZero
```

### 2. Start the backend

Navigate to the ASP.NET Core project:

```bash
cd RaceToZero.Api
dotnet restore
dotnet ef database update
dotnet run
```

Keep this terminal running while playing.

### 3. Start the frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
python -m http.server 5500
```

Then open:

```text
http://localhost:5500
```

The API address in `api.js` must match the address displayed when running `dotnet run`.

## File Structure

```text
RaceToZero/
├── frontend/
│   ├── index.html
│   ├── styles.css
│   ├── game.js
│   └── api.js
│
├── RaceToZero.Api/
│   ├── Program.cs
│   ├── Data/
│   ├── Models/
│   ├── Migrations/
│   └── RaceToZero.Api.csproj
│
├── README.md
└── .gitignore
```

- `game.js` contains the main game logic, timing, scoring, and leaderboard display.
- `api.js` handles communication with the backend.
- `RaceToZero.Api` contains the ASP.NET Core API and database functionality.
