# Security

- **Input**: validate everything from the client on the server: body, query, path and headers. Accept only known fields; never pass a request body straight to storage.
- **Queries**: always parameterised. Sort columns and directions come from an allow-list, never from user text. Escape `%` and `_` in `LIKE` searches.
- **Output**: errors never reveal stack traces, SQL, file paths or library messages. No `dangerouslySetInnerHTML` with user content.
- **Secrets**: read from environment variables, listed with empty values in the app's `.env.example`. Never log them or expose them through `NEXT_PUBLIC_`.
- **Limits**: cap page sizes and text lengths as the spec defines.
- **Files and commands**: never build a file path or shell command from user input.
