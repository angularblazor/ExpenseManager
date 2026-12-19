# ExpenseManager — Ledgerly Expense Manager

A full-stack personal expense tracker with a React dashboard, ASP.NET Core 10 API, PostgreSQL persistence, and Microsoft Entra ID single-tenant sign-in.

## Features

- Overview dashboard with current-month totals, transaction count, category breakdown, and spending trend chart.
- Create, edit, search, and delete expenses; manage custom expense categories.
- Monthly analytics API grouped by category and day.
- Microsoft Entra ID delegated authentication. Expense records and custom categories are isolated by the signed-in user's Entra object ID.
- Preview mode with sample data when Entra/API settings are not configured.

## Requirements

- Node.js 20+ and npm
- .NET 10 SDK
- PostgreSQL 15+
- A single-tenant Microsoft Entra app registration (required for live API access)

## Database setup

Create a PostgreSQL database named `expense_manager`, then run [database/schema.sql](database/schema.sql) against it. The SQL creates `expense_categories` and `expenses`, their indexes and constraints, and seeds common categories: Housing, Utilities, Groceries, Transportation, Healthcare, Dining, Entertainment, Shopping, Education, Travel, Insurance, Personal Care, Subscriptions, and Other.

The EF Core model and seed definitions are in [backend/ExpenseApi/Data/ExpenseDbContext.cs](backend/ExpenseApi/Data/ExpenseDbContext.cs) and [backend/ExpenseApi/Data/CommonCategories.cs](backend/ExpenseApi/Data/CommonCategories.cs). The SQL script is provided as the initial database setup. For future schema changes, add EF Core migrations and apply them with `dotnet ef database update`.

## Microsoft Entra setup (single tenant)

1. In Microsoft Entra admin center, register a **single-tenant** application for the SPA. Add a **Single-page application** redirect URI for `http://localhost:5173`.
2. Record the SPA application (client) ID and Directory (tenant) ID.
3. Register a separate API application. Under **Expose an API**, set its Application ID URI to `api://<API_CLIENT_ID>` and add a delegated scope named `access_as_user`.
4. In the SPA registration, add API permission for that delegated scope and grant consent as required by your tenant.
5. Set the SPA/API values below. Configure the API audience as the API registration's **Application (client) ID** (the v2 access-token audience). The API validates issuer and audience against the tenant-specific v2.0 endpoint; it does not accept common or organizational multi-tenant authorities.

Never commit client secrets, database passwords, or tokens. The SPA uses a public-client flow and must not contain a client secret.

## Run the frontend

Copy [.env.example](.env.example) to `.env`. Replace each placeholder with values from the app registrations. To browse the UI without Entra or a running API, leave the placeholders untouched; preview mode is populated with local sample data.

From the repository root:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

## Run the API

Set local configuration using environment variables or .NET user-secrets (do not put actual credentials in `appsettings.json`). Example PowerShell session:

```powershell
cd backend/ExpenseApi
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:Postgres" "Host=localhost;Port=5432;Database=expense_manager;Username=YOUR_DB_USER;Password=YOUR_DB_PASSWORD"
dotnet user-secrets set "Entra:TenantId" "YOUR_SINGLE_TENANT_DIRECTORY_ID"
dotnet user-secrets set "Entra:Audience" "YOUR_API_APPLICATION_CLIENT_ID"
dotnet run
```

The API uses the configured Postgres connection string. Development Swagger UI is available at the API's local HTTPS URL plus `/swagger`. The SPA expects `https://localhost:7043/api`; update `VITE_API_BASE_URL` in `.env` if your launch profile uses a different port. Trust the local ASP.NET HTTPS development certificate if your browser reports a local certificate warning (`dotnet dev-certs https --trust`).

### Configuration reference

| Setting | Purpose |
| --- | --- |
| `ConnectionStrings:Postgres` | PostgreSQL connection string; set through user-secrets or environment variable `ConnectionStrings__Postgres` |
| `Entra:TenantId` | Single tenant Directory (tenant) ID; environment variable `Entra__TenantId` |
| `Entra:Audience` | API Application (client) ID; environment variable `Entra__Audience` |
| `Cors:Origins` | Allowed SPA origins; local default is `http://localhost:5173` |
| `VITE_ENTRA_CLIENT_ID` | SPA app registration client ID |
| `VITE_ENTRA_TENANT_ID` | Single tenant Directory ID |
| `VITE_API_SCOPE` | Delegated API scope, e.g. `api://<API_CLIENT_ID>/access_as_user` |
| `VITE_API_BASE_URL` | API base URL, e.g. `https://localhost:7043/api` |

## API routes

All `/api` endpoints require a valid Entra access token.

- `GET /api/categories` — system categories plus the caller's custom categories
- `POST /api/categories`, `PUT /api/categories/{id}`, `DELETE /api/categories/{id}` — custom category management
- `GET /api/expenses?year=2026&month=12` — list caller's expenses, optionally filtered by month
- `GET /api/expenses/{id}`, `POST /api/expenses`, `PUT /api/expenses/{id}`, `DELETE /api/expenses/{id}` — expense CRUD
- `GET /api/analytics/monthly?year=2026&month=12` — monthly totals, category breakdown, and daily totals

Amounts are decimal currency values with two fractional digits. Expense dates use ISO `yyyy-MM-dd` and are stored as PostgreSQL `date` values.
