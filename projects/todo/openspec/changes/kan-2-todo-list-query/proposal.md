# Proposal

## Why

`GET /todos` returns every todo in creation order, so a client cannot narrow, order or page a long list. Source: Jira KAN-2.

## What Changes

- `GET /todos` accepts the optional query parameters `status`, `priority`, `categoryId`, `search`, `overdue`, `sort`, `order`, `page` and `limit`.
- The response gains `page` and `limit`. `total` becomes the number of matching todos across all pages.
- An invalid value returns 400 with a message for that parameter.
- **BREAKING**: without parameters the list now returns at most 20 todos (the default `limit`), not all of them. The ticket asks for this. Clients that need every todo must read all pages.

Out of scope (ticket): saved filters, and filtering by several values at once.

### Assumptions

The ticket does not settle these points. The engineer can change them before approving.

1. **Empty values**: an empty `search`, or only spaces, does not filter. An empty `categoryId` is an unknown category and gives an empty list. Any other empty value gives that parameter's 400.
2. **Repeated parameters**: the first value is used and the rest are ignored.
3. **Search text**: surrounding spaces are removed, and `%`, `_` and `\` are ordinary characters. Case is ignored for non-English letters too, as category names already do.
4. **Case**: only `status`, `priority` and `search` ignore case (AC2). `overdue`, `sort` and `order` values must match exactly.
5. **Several errors**: the first is reported, in the order status, priority, overdue, sort, order, page, limit.
6. **Numbers**: `page` and `limit` accept digits only, so `1.5`, `-1` and `1e1` are invalid. A `page` above 9007199254740991, the largest exact number in JavaScript, is also invalid.
7. **Unknown parameters** are ignored, as unknown body fields are.
8. **`order` without `sort`** applies to `createdAt`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todos`: "List and read todos" gains the paged response, and new requirements cover filters, sorting, paging and invalid values.

## Impact

- **Code**: `app/todos/route.ts`, `lib/todos.ts`, `lib/validation.ts`. `lib/db.ts` if the search function is registered there. No table changes and no new dependencies.
- **Tests**: the restart test in `tests/app-operation.test.ts` compares the whole list body, so it must expect `page` and `limit`.
- **Docs**: `README.md`, and the API sections of `prd/`.
- **Other changes**: builds on `m2-subtasks-and-completion`, which is not archived yet; the two change different requirements. `todo-web-ui` reads this list, so it must handle the 20-todo default.
