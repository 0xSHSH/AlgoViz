# HTTP API

The browser sends the Better Auth cookie. Use JSON and an Origin matching BETTER_AUTH_URL for writes. Paths below are relative to /api. Protected calls derive the owner from the session. No user ID parameter is accepted for selection.

| Path | Methods and data |
| --- | --- |
| health | GET reports database and account availability |
| auth/sign-up/email, auth/sign-in/email | POST email and password, plus name at registration (10–128 character password) |
| auth/get-session, auth/sign-out | GET session or POST an empty object to sign out |
| arrays, configs | GET with optional limit (1–50) and cursor, POST a named entry. DELETE /arrays/{id} or /configs/{id} |
| bookmarks | GET items, POST a slug such as sort:bubble, DELETE /bookmarks/{slug} |
| progress | GET completed lessons and totals, PUT or DELETE /progress/{slug} |
| preferences | GET or PUT theme (LIGHT, DARK, SYSTEM) and defaultSpeed |
| account | DELETE permanently removes account and associated records |

Array bodies contain name and values (2–200 integers from −999 through 999). A configuration contains name, module and config. Example:

```json
{"name":"Small","module":"COMPARE","config":{"algorithms":["bubble","merge"],"speed":2,"values":[4,1,3]}}
```

SORT takes algorithm, arrayKind and speed. SEARCH takes algorithm, target and speed. Inputs are optional in the API but always included by the saved setup controls. See src/lib/schemas.ts for enum values. Lists return items and nextCursor for arrays/configs. Application errors contain error.code and error.message. Expect 400 for validation, 401 for guest, 403 for origin, 404 for inaccessible rows, 409 for duplicates or limits, 429 for throttling and 503 for accounts unavailable. Auth endpoints use Better Auth responses.
