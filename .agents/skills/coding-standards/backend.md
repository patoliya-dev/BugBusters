# Backend

## Layers

- `app/**/route.ts`: read the request, call `lib/`, return the response. No rules or queries here.
- `lib/validation`: turns unknown input into typed values, or throws an API error.
- `lib/services`: business rules. Knows nothing about HTTP requests or responses.
- `lib/db`: connection, schema and queries. The only place that touches storage.

## Routes

- URLs match the spec exactly, with no added `/api` prefix. A `page.tsx` and a `route.ts` cannot share a folder, so give UI pages a different path.
- In Next.js 16 `params` is a promise: `const { id } = await params`.
- List and detail endpoints must return current data, never a cached or build-time response.
- 204 responses have no body.

## Errors

- One error class holding status and message, and one wrapper used by every handler that turns it into the spec's error format.
- Copy statuses and messages from the spec character for character, each defined once.
- A body that is not valid JSON, or not a JSON object, is a 400. A wrong type is a 400, never a 500.
- Unexpected errors return a generic 500 in the same format; log the details on the server.
- Check in this order unless the spec says otherwise: resource exists (404), input is valid (400), business rules (409).

## Validation

- Trim before checking for empty. Check boundaries exactly: the maximum passes, one more fails.
- Dates must be real calendar dates: `2026-02-30` is invalid even though it fits the format.
- In PATCH, a missing field means "leave unchanged" and `null` means "clear". Check which fields were sent, not whether they are truthy.
- Query parameters are strings: parse strictly, so `1abc` and `1.5` are not page numbers.

## Data

- Storage needs no separate server and survives restarts. Use a SQLite file unless the spec says otherwise. Its path comes from an environment variable with a default, so tests can use a throwaway file. Data files are gitignored.
- Create or upgrade the schema automatically at startup, without losing existing data.
- Enforce uniqueness and relations in the database as well as in code. Use a transaction when several writes belong together.
- Filter, sort and page in the query, not in memory. End every sort with a unique, stable tiebreaker.
- Store timestamps in UTC and return them in the spec's format.
