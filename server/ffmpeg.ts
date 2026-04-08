import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

const execFileAsync = promisify(execFile);

/**
 * FFmpeg rendering configuration and utilities.
 */

export interface CaptionStyle {
  preset?: 'IMPACT' | 'GLOW' | 'STACK' | 'SMASH' | 'CLEAN' | 'CHAOS';
  font?: string;
  fontSize?: number;
  textColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  backgroundColor?: string;
  animation?: 'pop' | 'slide-up' | 'fade' | 'slam' | 'none';
  position?: 'top' | 'center' | 'bottom';
  wordsPerGroup?: number;
}

export interface CaptionSegment {
  text: string;
  startTime: number; // in seconds
  endTime: number;
}

/**
 * Concatenate multiple video files into one.
 * Returns path to the concatenated video.
 */
export async function concatenateVideos(
  videoPaths: string[],
  outputPath: string
): Promise<string> {
  if (videoPaths.length === 0) {
    throw new Error('No video files provided');
  }

  if (videoPaths.length === 1) {
    // If only one video, copy it to output
    await fs.promises.copyFile(videoPaths[0], outputPath);
    return outputPath;
  }

  // Create concat demuxer file
  const concatFile = `${outputPath}.txt`;
  const concatContent = videoPaths
    .map(p => `file '${p.replace(/'/g, "'\\''")}'`)
    .join('\n');

  await fs.promises.writeFile(concatFile, concatContent);

  try {
    await execFileAsync('ffmpeg', [
      '-f', 'concat',
      '-safe', '0',
      '-i', concatFile,
      '-c', 'copy',
      '-y',
      outputPath
    ]);

    await fs.promises.unlink(concatFile);
    return outputPath;
  } catch (error) {
    await fs.promises.unlink(concatFile).catch(() => {});
    throw error;
  }
}

/**
 * Mix audio tracks with volume control.
 * Returns path to the mixed audio.
 */
export async function mixAudio(
  mainAudioPath: string | null,
  bgmAudioPath: string | null,
  mainVolume: number = 1.0,
  bgmVolume: number = 0.5,
  bgmStartOffset: number = 0,
  bgmFadeIn: boolean = false,
  bgmFadeOut: boolean = false,
  outputPath: string
): Promise<string> {
  if (!mainAudioPath && !bgmAudioPath) {
    throw new Error('At least one audio source is required');
  }

  if (!mainAudioPath) {
    // Only BGM
    await execFileAsync('ffmpeg', [
      '-i', bgmAudioPath!,
      '-af', `volume=${bgmVolume}`,
      '-y',
      outputPath
    ]);
    return outputPath;
  }

  if (!bgmAudioPath) {
    // Only main audio
    await execFileAsync('ffmpeg', [
      '-i', mainAudioPath,
      '-af', `volume=${mainVolume}`,
      '-y',
      outputPath
    ]);
    return outputPath;
  }

  // Mix both: main audio + BGM
  let bgmFilter = `volume=${bgmVolume}`;
  
  if (bgmFadeIn) {
    bgmFilter += ',afade=t=in:st=0:d=2';
  }
  if (bgmFadeOut) {
    bgmFilter += ',afade=t=out:st=-2:d=2';
  }

  const filterComplex = `
    [0]volume=${mainVolume}[main];
    [1]${bgmFilter}[bgm];
    [main][bgm]amix=inputs=2:duration=first[out]
  `;

  const args = [
    '-i', mainAudioPath,
    '-i', bgmAudioPath,
    '-filter_complex', filterComplex.replace(/\n/g, ''),
    '-map', '[out]',
    '-y',
    outputPath
  ];

  if (bgmStartOffset > 0) {
    // Add delay to BGM
    args.splice(2, 0, '-ss', bgmStartOffset.toString());
  }

  await execFileAsync('ffmpeg', args);
  return outputPath;
}

/**
 * Generate FFmpeg drawtext filter for captions.
 */
function generateDrawtextFilter(
  captions: CaptionSegment[],
  style: CaptionStyle,
  videoWidth: number = 1080,
  videoHeight: number = 1920
): string {
  // This is a simplified version. Full implementation would generate
  // complex drawtext filters or use .ass subtitle files for better control.
  
  const fontPath = style.font || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
  const fontSize = style.fontSize || 60;
  const textColor = style.textColor || 'white';
  const x = 'w/2-text_w/2'; // Center horizontally
  
  let y = 'h/2-text_h/2'; // Center vertically
  if (style.position === 'top') {
    y = '50';
  } else if (style.position === 'bottom') {
    y = 'h-text_h-50';
  }

  // Simplified drawtext filter
  return `drawtext=fontfile=${fontPath}:fontsize=${fontSize}:fontcolor=${textColor}:x=${x}:y=${y}`;
}

/**
 * Burn captions into video using FFmpeg.
 * Returns path to the output video.
 */
export async function burnCaptions(
  videoPath: string,
  audioPath: string,
  captions: CaptionSegment[],
  style: CaptionStyle,
  outputPath: string,
  videoWidth: number = 1080,
  videoHeight: number = 1920
): Promise<string> {
  // For now, we'll use a simple approach with drawtext
  // In production, you'd want to use .ass subtitle files for better control

  const drawtextFilter = generateDrawtextFilter(captions, style, videoWidth, videoHeight);

  await execFileAsync('ffmpeg', [
    '-i', videoPath,
    '-i', audioPath,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '23',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-vf', drawtextFilter,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-y',
    outputPath
  ]);

  return outputPath;
}

/**
 * Render final video with all processing.
 */
export async function renderVideo(
  videoPath: string,
  audioPath: string,
  captions: CaptionSegment[],
  style: CaptionStyle,
  quality: 'standard' | 'high',
  outputPath: string
): Promise<string> {
  const crf = quality === 'high' ? 18 : 23; // Lower CRF = higher quality
  const preset = quality === 'high' ? 'slow' : 'medium';

  const drawtextFilter = generateDrawtextFilter(captions, style);

  await execFileAsync('ffmpeg', [
    '-i', videoPath,
    '-i', audioPath,
    '-c:v', 'libx264',
    '-preset', preset,
    '-crf', crf.toString(),
    '-c:a', 'aac',
    '-b:a', '128k',
    '-vf', drawtextFilter,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-y',
    outputPath
  ]);

  return outputPath;
}

/**
 * Get video duration in seconds.
 */
export async function getVideoDuration(videoPath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1:noprint_wrappers=1',
      videoPath
    ]);
    return parseFloat(stdout.trim());
  } catch (error) {
    console.error('Error getting video duration:', error);
    return 0;
  }
}

/**
 * Extract audio from video.
 */
export async function extractAudio(
  videoPath: string,
  outputPath: string
): Promise<string> {
  await execFileAsync('ffmpeg', [
    '-i', videoPath,
    '-q:a', '9',
    '-n',
    outputPath
  ]);
  return outputPath;
}
