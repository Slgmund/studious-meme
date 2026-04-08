import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, renderJobs, apiKeys, sessions, RenderJob, InsertRenderJob, ApiKey, InsertApiKey, Session, InsertSession } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ Render Jobs ============

export async function createRenderJob(job: InsertRenderJob): Promise<RenderJob> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(renderJobs).values(job);
  const result = await db.select().from(renderJobs).where(eq(renderJobs.id, job.id)).limit(1);
  return result[0]!;
}

export async function getRenderJob(jobId: string): Promise<RenderJob | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(renderJobs).where(eq(renderJobs.id, jobId)).limit(1);
  return result[0];
}

export async function getRenderJobsBySession(sessionId: string): Promise<RenderJob[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(renderJobs)
    .where(eq(renderJobs.sessionId, sessionId))
    .orderBy(desc(renderJobs.createdAt));
}

export async function updateRenderJob(jobId: string, updates: Partial<RenderJob>): Promise<RenderJob | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const { id, ...updateData } = updates;
  await db.update(renderJobs).set(updateData).where(eq(renderJobs.id, jobId));
  return getRenderJob(jobId);
}

// ============ API Keys ============

export async function createApiKey(key: InsertApiKey): Promise<ApiKey> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(apiKeys).values(key);
  const result = await db.select().from(apiKeys).where(eq(apiKeys.id, key.id)).limit(1);
  return result[0]!;
}

export async function getApiKeysBySession(sessionId: string): Promise<ApiKey[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(apiKeys)
    .where(eq(apiKeys.sessionId, sessionId))
    .orderBy(desc(apiKeys.createdAt));
}

export async function getApiKeyByHash(keyHash: string): Promise<ApiKey | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(apiKeys).where(eq(apiKeys.keyHash, keyHash)).limit(1);
  return result[0];
}

export async function updateApiKeyLastUsed(keyId: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, keyId));
}

// ============ Sessions ============

export async function createSession(session: InsertSession): Promise<Session> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(sessions).values(session);
  const result = await db.select().from(sessions).where(eq(sessions.id, session.id)).limit(1);
  return result[0]!;
}

export async function getSession(sessionId: string): Promise<Session | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
  return result[0];
}

export async function updateSessionActivity(sessionId: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  await db.update(sessions).set({ lastActivityAt: new Date() }).where(eq(sessions.id, sessionId));
}

export async function deleteExpiredSessions(): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  // Note: This should be called periodically via a cron job
  // For now, we'll just mark it as a cleanup function
  // await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
}
