import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { nanoid } from "nanoid";
import { transcribeAudio } from "./_core/voiceTranscription";
import { storagePut, storageGet } from "./storage";
import {
  createRenderJob,
  getRenderJob,
  getRenderJobsBySession,
  updateRenderJob,
  createApiKey,
  getApiKeysBySession,
  getApiKeyByHash,
  updateApiKeyLastUsed,
  createSession,
  getSession,
  updateSessionActivity,
} from "./db";
import {
  generateSessionId,
  generateJobId,
  generateApiKey,
  hashApiKey,
  generateDownloadToken,
  getDownloadTokenExpiry,
  isDownloadTokenValid,
  safeJsonParse,
  parseDecimal,
} from "./utils";
import { concatenateVideos, mixAudio, burnCaptions, renderVideo, getVideoDuration, extractAudio, CaptionStyle, CaptionSegment } from "./ffmpeg";
import { queueRenderJob } from "./renderWorker";
import path from "path";
import os from "os";

// Session middleware
const withSession = publicProcedure.use(async ({ ctx, next }) => {
  let sessionId = ctx.req.cookies?.[COOKIE_NAME];

  if (!sessionId) {
    sessionId = generateSessionId();
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.cookie(COOKIE_NAME, sessionId, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 }); // 7 days
    await createSession({
      id: sessionId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
  } else {
    await updateSessionActivity(sessionId);
  }

  return next({ ctx: { ...ctx, sessionId } });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ File Upload ============
  files: router({
    uploadVideo: withSession.input(z.object({
      fileName: z.string(),
      fileSize: z.number(),
    })).mutation(async ({ input, ctx }) => {
      const fileKey = `videos/${ctx.sessionId}/${nanoid()}-${input.fileName}`;
      return { success: true, fileKey };
    }),

    uploadAudio: withSession.input(z.object({
      fileName: z.string(),
      fileSize: z.number(),
    })).mutation(async ({ input, ctx }) => {
      const fileKey = `audio/${ctx.sessionId}/${nanoid()}-${input.fileName}`;
      return { success: true, fileKey };
    }),

    uploadBGM: withSession.input(z.object({
      fileName: z.string(),
      fileSize: z.number(),
    })).mutation(async ({ input, ctx }) => {
      const fileKey = `bgm/${ctx.sessionId}/${nanoid()}-${input.fileName}`;
      return { success: true, fileKey };
    }),
  }),

  // ============ Transcription ============
  transcription: router({
    generateCaptions: withSession.mutation(
      async ({ input, ctx }) => {
        const { audioUrl } = z.object({ audioUrl: z.string() }).parse(input);

        try {
          const result = await transcribeAudio({
            audioUrl,
            language: "en",
          });

          // Convert Whisper segments to caption format
          const captions: CaptionSegment[] = [];
          if ('segments' in result && result.segments) {
            captions.push(...result.segments.map((seg: any) => ({
              text: seg.text.trim(),
              startTime: seg.start,
              endTime: seg.end,
            })));
          }

          return { success: true, captions };
        } catch (error) {
          console.error("Transcription error:", error);
          throw new Error("Failed to transcribe audio");
        }
      }
    ),
  }),

  // ============ Render Jobs ============
  render: router({
    createJob: withSession.input(z.object({
      videoFileKeys: z.array(z.string()),
      audioFileKey: z.string().optional(),
      bgmFileKey: z.string().optional(),
      keepOriginalAudio: z.boolean().default(false),
      mainAudioVolume: z.number().default(1.0),
      bgmVolume: z.number().default(0.5),
      bgmFadeIn: z.boolean().default(false),
      bgmFadeOut: z.boolean().default(false),
      bgmStartOffset: z.number().default(0),
      captionStyle: z.union([z.string(), z.record(z.string(), z.any())]),
      quality: z.enum(["standard", "high"]).default("standard"),
      webhookUrl: z.string().optional(),
    })).mutation(
      async ({ input: jobInput, ctx }) => {

        const jobId = generateJobId();
        const job = await createRenderJob({
          id: jobId,
          sessionId: ctx.sessionId,
          status: "pending",
          videoFileKeys: JSON.stringify(jobInput.videoFileKeys),
          audioFileKey: jobInput.audioFileKey,
          bgmFileKey: jobInput.bgmFileKey,
          keepOriginalAudio: jobInput.keepOriginalAudio,
          mainAudioVolume: jobInput.mainAudioVolume as any,
          bgmVolume: jobInput.bgmVolume as any,
          bgmFadeIn: jobInput.bgmFadeIn,
          bgmFadeOut: jobInput.bgmFadeOut,
          bgmStartOffset: jobInput.bgmStartOffset as any,
          captionStyle: typeof jobInput.captionStyle === "string" ? jobInput.captionStyle : JSON.stringify(jobInput.captionStyle),
          quality: jobInput.quality,
          webhookUrl: jobInput.webhookUrl,
        });

        // Queue rendering asynchronously (non-blocking)
        queueRenderJob(jobId);

        return { jobId: job.id, status: job.status };
      }
    ),

    getJob: withSession.query(async ({ input, ctx }) => {
      const { jobId } = z.object({ jobId: z.string() }).parse(input);
      const job = await getRenderJob(jobId);

      if (!job || job.sessionId !== ctx.sessionId) {
        throw new Error("Job not found or access denied");
      }

      return job;
    }),

    listJobs: withSession.query(async ({ ctx }) => {
      return await getRenderJobsBySession(ctx.sessionId);
    }),

    getDownload: withSession.query(async ({ input, ctx }) => {
      const { jobId, token } = z.object({ jobId: z.string(), token: z.string() }).parse(input);
      const job = await getRenderJob(jobId);

      if (!job || job.sessionId !== ctx.sessionId) {
        throw new Error("Job not found or access denied");
      }

      if (job.downloadToken !== token || !isDownloadTokenValid(job.downloadTokenExpiry)) {
        throw new Error("Invalid or expired download token");
      }

      if (!job.outputUrl) {
        throw new Error("Output not ready");
      }

      return { url: job.outputUrl };
    }),
  }),

  // ============ API Keys ============
  apiKeys: router({
    generate: withSession.mutation(async ({ input, ctx }) => {
      const { name } = z.object({ name: z.string() }).parse(input);
      const { key, hash } = generateApiKey();

      const apiKey = await createApiKey({
        id: nanoid(),
        sessionId: ctx.sessionId,
        keyHash: hash,
        name,
      });

      return { key, name: apiKey.name, createdAt: apiKey.createdAt };
    }),

    list: withSession.query(async ({ ctx }) => {
      const keys = await getApiKeysBySession(ctx.sessionId);
      return keys.map(k => ({
        id: k.id,
        name: k.name,
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt,
      }));
    }),
  }),

  // ============ Automation / Webhook ============
  automation: router({
    updateWebhook: withSession.mutation(async ({ input, ctx }) => {
      const { jobId, webhookUrl } = z.object({
        jobId: z.string(),
        webhookUrl: z.string().url(),
      }).parse(input);

      const job = await getRenderJob(jobId);
      if (!job || job.sessionId !== ctx.sessionId) {
        throw new Error("Job not found or access denied");
      }

      await updateRenderJob(jobId, { webhookUrl });
      return { success: true };
    }),
  }),
});

export type AppRouter = typeof appRouter;
