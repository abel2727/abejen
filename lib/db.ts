import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { attachDatabasePool } from "@vercel/functions";
import { parseEnv } from "@neon/env";
import { Pool } from "pg";
import neonConfig from "@/neon";

declare global {
    var prisma: PrismaClient | undefined;
}

function createClient() {
    // Neon's POOLED connection string (DATABASE_URL), validated against neon.ts.
    const { postgres } = parseEnv(neonConfig, ["DATABASE_URL"]);

    // node-postgres pool (recommended by Neon for Vercel Fluid compute).
    const pool = new Pool({ connectionString: postgres.databaseUrl, max: 10 });

    // Lets Vercel close idle connections before a function instance is suspended.
    attachDatabasePool(pool);

    return new PrismaClient({ adapter: new PrismaPg(pool) });
}

export const db = globalThis.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalThis.prisma = db;
