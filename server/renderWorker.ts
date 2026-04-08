import path from 'path';
import os from 'os';
import fs from 'fs';
import { updateRenderJob, getRenderJob } from './db';
import { storagePut, storageGet } from './storage';
import { concatenateVideos, mixAudio, burnCaptions, renderVideo, extractAudio, CaptionStyle, CaptionSegment } from './ffmpeg';
import { generateDownloadToken, getDownloadTokenExpiry, safeJsonParse } from './utils';
import { notifyOwner } from './_core/notification';

/**
 * Render worker that processes video jobs asynchronously.
 * In production, this would run in a separate worker process or queue (Bull, RabbitMQ, etc.)
 */

export async function processRenderJob(jobId: string): Promise<void> {
  const tmpDir = path.join(os.tmpdir(), `burncap-${jobId}`);
  
  try {
    // Create temp directory
    await fs.promises.mkdir(tmpDir, { recursive: true });

    // Get job from database
    const job = await getRenderJob(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    if (job.status !== 'pending') {
      console.log(`Job ${jobId} is already ${job.status}, skipping`);
      return;
    }

    // Update status to processing
    await updateRenderJob(jobId, { status: 'processing' });

    // Download video files from storage
    const videoFileKeys = JSON.parse(job.videoFileKeys);
    const videoPaths: string[] = [];

    for (let i = 0; i < videoFileKeys.length; i++) {
      const fileKey = videoFileKeys[i];
      const videoPath = path.join(tmpDir, `video-${i}.mp4`);
      
      // Download from storage
      const storageResult = await storageGet(fileKey);
      const url = storageResult.url;
      const response = await fetch(url);
      const buffer = await response.arrayBuffer();
      await fs.promises.writeFile(videoPath, Buffer.from(buffer));
      videoPaths.push(videoPath);
    }

    // Concatenate videos if multiple
    const concatVideoPath = path.join(tmpDir, 'concat.mp4');
    await concatenateVideos(videoPaths, concatVideoPath);

    // Handle audio
    let finalAudioPath: string | null = null;

    if (job.keepOriginalAudio && videoPaths.length > 0) {
      // Extract audio from first video
      finalAudioPath = path.join(tmpDir, 'extracted-audio.aac');
      await extractAudio(videoPaths[0], finalAudioPath);
    }

    // If main audio file is provided, use it
    if (job.audioFileKey) {
      const mainAudioPath = path.join(tmpDir, 'main-audio.aac');
      const storageResult = await storageGet(job.audioFileKey);
      const response = await fetch(storageResult.url);
      const buffer = await response.arrayBuffer();
      await fs.promises.writeFile(mainAudioPath, Buffer.from(buffer));
      finalAudioPath = mainAudioPath;
    }

    // Mix with BGM if provided
    if (job.bgmFileKey) {
      const bgmPath = path.join(tmpDir, 'bgm.aac');
      // Download from storage
      const storageResult = await storageGet(job.bgmFileKey);
      const url = storageResult.url;
      const response = await fetch(url);
      const buffer = await response.arrayBuffer();
      await fs.promises.writeFile(bgmPath, Buffer.from(buffer));

      const mixedAudioPath = path.join(tmpDir, 'mixed-audio.aac');
      await mixAudio(
        finalAudioPath,
        bgmPath,
        parseFloat(job.mainAudioVolume.toString()),
        parseFloat(job.bgmVolume.toString()),
        parseFloat(job.bgmStartOffset.toString()),
        job.bgmFadeIn,
        job.bgmFadeOut,
        mixedAudioPath
      );
      finalAudioPath = mixedAudioPath;
    }

    // If no audio, create silent audio
    if (!finalAudioPath) {
      finalAudioPath = path.join(tmpDir, 'silent-audio.aac');
      // Create 1 second of silence using ffmpeg
      const { execFile } = await import('child_process');
      const { promisify } = await import('util');
      const execFileAsync = promisify(execFile);
      await execFileAsync('ffmpeg', [
        '-f', 'lavfi',
        '-i', 'anullsrc=r=44100:cl=mono',
        '-t', '1',
        '-q:a', '9',
        '-acodec', 'libmp3lame',
        finalAudioPath
      ]);
    }

    // Continue processing...

    // Parse caption style
    let captionStyle: CaptionStyle = {};
    if (typeof job.captionStyle === 'string') {
      if (job.captionStyle.match(/^[A-Z]+$/)) {
        // It's a preset name
        captionStyle = { preset: job.captionStyle as any };
      } else {
        captionStyle = safeJsonParse(job.captionStyle, {});
      }
    }

    // For now, render without captions (simplified)
    // In production, you'd parse captions from job.captions or generate them
    const outputPath = path.join(tmpDir, 'output.mp4');
    
    await renderVideo(
      concatVideoPath,
      finalAudioPath,
      [], // Empty captions for now
      captionStyle,
      job.quality as 'standard' | 'high',
      outputPath
    );

    // Almost done...

    // Upload output to storage
    const outputBuffer = await fs.promises.readFile(outputPath);
    const storageKey = `renders/${job.sessionId}/${jobId}/output.mp4`;
    const { url: outputUrl } = await storagePut(storageKey, outputBuffer, 'video/mp4');

    // Generate download token
    const downloadToken = generateDownloadToken();
    const downloadTokenExpiry = getDownloadTokenExpiry();

    // Update job with completion
    await updateRenderJob(jobId, {
      status: 'completed',
      outputFileKey: storageKey,
      outputUrl,
      downloadToken,
      downloadTokenExpiry,
      completedAt: new Date(),
      webhookSent: !!job.webhookUrl,
    });

    // Notify owner if webhook is configured
    if (job.webhookUrl) {
      try {
        await fetch(job.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId,
            status: 'completed',
            outputUrl,
            downloadToken,
            downloadTokenExpiry,
          }),
        });
      } catch (error) {
        console.error(`Failed to send webhook for job ${jobId}:`, error);
      }
    }

    // Notify owner
    await notifyOwner({
      title: 'Render Job Completed',
      content: `Job ${jobId} completed successfully. Output: ${outputUrl}`,
    });

  } catch (error) {
    console.error(`Error processing render job ${jobId}:`, error);

    // Update job with error
    await updateRenderJob(jobId, {
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    });

    // Notify owner of failure
    await notifyOwner({
      title: 'Render Job Failed',
      content: `Job ${jobId} failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    });

  } finally {
    // Cleanup temp directory
    try {
      await fs.promises.rm(tmpDir, { recursive: true, force: true });
    } catch (error) {
      console.error(`Failed to cleanup temp directory ${tmpDir}:`, error);
    }
  }
}

/**
 * Start processing a job asynchronously (non-blocking).
 * In production, you'd queue this with Bull or similar.
 */
export function queueRenderJob(jobId: string): void {
  // Process asynchronously without blocking the request
  setImmediate(() => {
    processRenderJob(jobId).catch(error => {
      console.error(`Unhandled error in render worker for job ${jobId}:`, error);
    });
  });
}
