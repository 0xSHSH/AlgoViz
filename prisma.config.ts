import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7 reads the connection string from this file, not from schema.prisma.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL },
});
