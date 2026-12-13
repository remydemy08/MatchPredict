# MatchPredict AI backend

## Authentication setup

Set the database connection values in `.env`. No SMTP configuration is needed.
The backend creates the `users` and `user_sessions` tables on startup. On upgrade,
it removes legacy email-verification columns while preserving user records and
password hashes. Keep `.env` private and do not commit database credentials.

Set `CLIENT_ORIGIN` to the frontend origin. For multiple trusted origins, provide a
comma-separated list. The frontend API base URL can be set with
`VITE_API_BASE_URL` using `frontend/.env.example` as a template.

Accounts can log in immediately after registration. Passwords are bcrypt-hashed.
Authenticated sessions use a seven-day, HttpOnly cookie and are revoked on logout.

## Auth endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

`GET /api/matches/top-today` remains public for the home page. Other match,
league, team, and synchronization API routes require authentication.
The daily prediction list ranks today's scheduled fixtures by the strongest
estimated outcome (`1WIN`, `2WIN`, `XDRAW`, or `OVER`). It includes recent form,
same-league head-to-head results, and marks predictions with limited history as
`LOW CONFIDENCE`. Injury and suspension data is not available from the connected
data source.

## Match filtering

- `GET /api/matches/leagues` returns the supported football API competition
  catalog, including stored database league IDs where available. The provider
  publishes 74 competition codes but does not expose a live competition-list
  endpoint; fixtures remain empty until that competition is synchronized.
- `GET /api/matches` accepts `leagueId` or `leagueCode`, `period` (`all`,
  `today`, `tomorrow`, `upcoming`, `live`, or `finished`), `teamSearch`, `page`,
  and `pageSize` (1-100). Paginated requests return `matches` and `pagination`;
  unpaginated requests retain the legacy array response.
- `POST /api/sync/league` imports the current season for one supported API
  competition. Fixture pages are fetched sequentially and HTTP 429 responses
  are retried a limited number of times. The current provider catalog does not
  include the CAF Confederation Cup.

Run `npm run db:migrate-match-status` to add provider statuses while retaining
existing match status values.

Password reset is not currently supported.
