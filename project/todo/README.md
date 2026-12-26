# Todo

Next.js app in `project/todo`. Run `npm run dev` (or other npm scripts) from this directory.

## Database (Prisma ORM 8)

Each PostgreSQL schema has its own file: `prisma/todo.prisma` (`todo.todos`) and `prisma/catalog.prisma` (`catalog.categories`). New `.prisma` files are picked up automatically, but must start with `// use prisma-8`.

After editing a `.prisma` file:

```bash
npm run db:emit                    # regenerate prisma/contract.{json,d.ts}
npm run db:plan -- --name <name>   # write a migration
npm run db:migrate                 # apply it to DATABASE_URL
```

Query with the client from `lib/db.ts`:

```ts
import { db } from "@/lib/db"

const todos = await db.orm.todo.Todo.include("category").all()
```
