import "dotenv/config"
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config"
import { definePrismaConfig } from "prisma/config"

export default definePrismaConfig({
  orm: ormConfig({
    // One file per PostgreSQL schema; all files merge into one contract.
    contract: "./prisma/**/*.prisma",
    db: {
      connection: process.env.DATABASE_URL!,
    },
  }),
})
