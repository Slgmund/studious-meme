import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Session-based render jobs.
 * Each job tracks a video rendering request with its configuration and output.
 */
export const renderJobs = mysqlTable("renderJobs", {
  id: varchar("id", { length: 64 }).primaryKey(), // nanoid
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  
  // Input file references (S3 keys)
  videoFileKeys: text("videoFileKeys").notNull(), // JSON array of S3 keys
  audioFileKey: varchar("audioFileKey", { length: 255 }),
  bgmFileKey: varchar("bgmFileKey", { length: 255 }),
  keepOriginalAudio: boolean("keepOriginalAudio").default(false).notNull(),
  
  // Audio mixing config
  mainAudioVolume: decimal("mainAudioVolume", { precision: 3, scale: 2 }).default("1.0").notNull(),
  bgmVolume: decimal("bgmVolume", { precision: 3, scale: 2 }).default("0.5").notNull(),
  bgmFadeIn: boolean("bgmFadeIn").default(false).notNull(),
  bgmFadeOut: boolean("bgmFadeOut").default(false).notNull(),
  bgmStartOffset: decimal("bgmStartOffset", { precision: 8, scale: 2 }).default("0").notNull(),
  
  // Caption config
  captionStyle: text("captionStyle").notNull(), // JSON: preset name or custom style object
  
  // Export config
  quality: mysqlEnum("quality", ["standard", "high"]).default("standard").notNull(),
  
  // Output
  outputFileKey: varchar("outputFileKey", { length: 255 }),
  outputUrl: text("outputUrl"),
  downloadToken: varchar("downloadToken", { length: 64 }),
  downloadTokenExpiry: timestamp("downloadTokenExpiry"),
  
  // Webhook
  webhookUrl: text("webhookUrl"),
  webhookSent: boolean("webhookSent").default(false).notNull(),
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  completedAt: timestamp("completedAt"),
  
  // Error tracking
  errorMessage: text("errorMessage"),
});

export type RenderJob = typeof renderJobs.$inferSelect;
export type InsertRenderJob = typeof renderJobs.$inferInsert;

/**
 * API keys for programmatic access (no auth required, session-based).
 */
export const apiKeys = mysqlTable("apiKeys", {
  id: varchar("id", { length: 64 }).primaryKey(), // nanoid
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  keyHash: varchar("keyHash", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  lastUsedAt: timestamp("lastUsedAt"),
});

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = typeof apiKeys.$inferInsert;

/**
 * Session metadata for tracking user sessions without authentication.
 */
export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 64 }).primaryKey(), // nanoid
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  lastActivityAt: timestamp("lastActivityAt").defaultNow().onUpdateNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
});

export type Session = typeof sessions.$inferSelect;
export type InsertSession = typeof sessions.$inferInsert;
