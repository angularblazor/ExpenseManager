# Workspace guidance

- Frontend: React ES6 JSX + Vite, Ant Design, Recharts, and MSAL Browser/React.
- Backend: ASP.NET Core 10 Web API with EF Core and Npgsql; PostgreSQL is the source of truth.
- Authentication is single-tenant Microsoft Entra ID. Keep all user-owned queries scoped to the token's `oid` claim.
- Do not commit credentials. Use `.env` locally for Vite values and .NET user-secrets/environment variables for API settings.
- Keep `database/schema.sql` and EF Core model/seed definitions in sync when changing database structure or default categories.
- Validate frontend changes with `npm run build`; validate backend changes with `dotnet build backend/ExpenseApi/ExpenseApi.csproj`.
