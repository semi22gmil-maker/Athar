# ATHAR architecture

ATHAR keeps the browser application and the REST API in separate TypeScript apps in this repository:

- `frontend/` is a React + Vite single-page application. It owns Arabic RTL pages, feature navigation, client-side validation, and generated API hooks.
- `backend/` is a NestJS application. Controllers validate and route HTTP requests; application services enforce report, account, messaging, and matching rules; Prisma accesses PostgreSQL.
- The generated contract in `lib/api-spec/openapi.yaml` is the API source of truth. `lib/api-client-react` generates typed React Query hooks from it.
- The API is mounted at `/api`. The web app never queries PostgreSQL directly.
- JWTs identify a user, while guards reload the account for each protected request. Disabled and archived accounts therefore lose access even if a previous token has not expired.
- Photo bytes use Replit App Storage presigned uploads. PostgreSQL stores only the object path and image metadata.

## Request flow

1. A page calls a generated hook from `@workspace/api-client-react`.
2. The hook sends JSON to the NestJS API. Mutations include a bearer token when one exists.
3. NestJS guards enforce authentication, role access, account state, and ownership.
4. DTO validation rejects undeclared fields and malformed input before services run.
5. Services apply business rules and use Prisma transactions for state changes and status history.
6. Services create notifications and activity events as part of report, message, account, and match workflows.

## Trust boundaries

- Public report list and detail responses use explicit select lists that exclude reporter names, phone numbers, user IDs, and message data.
- Admin users can manage users and roles but cannot create reports, approve reports, or make authority decisions.
- Report status history is append-only at the application layer. Reports and accounts are soft-archived; their records and relationships are retained.
- Matching is a transparent rule-based suggestion. A human authority must review every suggested match, and confirming a match never closes a report.
