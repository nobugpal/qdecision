import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { getAppConfig } from "@/lib/env";
import { PrismaClient } from "@/generated/prisma/client";

declare global {
  var __qdecisionPrisma__: PrismaClient | undefined;
}

const adapter = new PrismaBetterSqlite3({
  url: getAppConfig().databaseUrl
});

export const prisma =
  globalThis.__qdecisionPrisma__ ??
  new PrismaClient({
    adapter
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__qdecisionPrisma__ = prisma;
}
