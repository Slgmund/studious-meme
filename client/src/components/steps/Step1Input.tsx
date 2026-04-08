import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Upload, X, GripVertical, Loader2 } from "lucide-react";
import { SessionData } from "@/pages/Home";
import { trpc } from "@/lib/trpc";

interface Step1InputProps {
  data: SessionData;
  onUpdate: (updates: Partial<SessionData>) => void;
  onNext: () => void;
}

export default function Step1Input({ data, onUpdate, onNext }: Step1InputProps) {
  const [videoError, setVideoError] = useState<string>("");
  const [audioError, setAudioError] = useState<string>("");
  const [uploading, setUploading] = useState(false);

  const uploadVideoMutation = trpc.files.uploadVideo.useMutation();
  const uploadAudioMutation = trpc.files.uploadAudio.useMutation();

  const handleVideoDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f =>
      ["video/mp4", "video/quicktime", "video/webm"].includes(f.type)
    );
    if (files.length === 0) {
      setVideoError("Only .mp4, .mov, and .webm files are supported");
      return;
    }
    setVideoError("");
    setUploading(true);

    try {
      // Upload each video file to S3
      const uploadedVideos = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        
        const result = await uploadVideoMutation.mutateAsync({
          fileName: file.name,
          fileSize: file.size,
        });

        uploadedVideos.push({
          file,
          fileKey: result.fileKey,
        });
      }

      // Add to existing videos
      onUpdate({
        videoFiles: [...data.videoFiles, ...files],
        videos: [...data.videos, ...uploadedVideos],
      });
    } catch (err) {
      setVideoError("Failed to upload video files. Please try again.");
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const handleAudioDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f =>
      ["audio/mpeg", "audio/wav", "audio/aac"].includes(f.type)
    );
    if (files.length === 0) {
      setAudioError("Only .mp3, .wav, and .aac files are supported");
      return;
    }
    if (files.length > 1) {
      setAudioError("Only one audio file is allowed");
      return;
    }
    setAudioError("");
    setUploading(true);

    try {
      const file = files[0];
      const result = await uploadAudioMutation.mutateAsync({
        fileName: file.name,
        fileSize: file.size,
      });

      onUpdate({
        audioFile: file,
        mainAudio: {
          file,
          fileKey: result.fileKey,
        },
      });
    } catch (err) {
      setAudioError("Failed to upload audio file. Please try again.");
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const removeVideo = (index: number) => {
    onUpdate({
      videoFiles: data.videoFiles.filter((_: File, i: number) => i !== index),
      videos: data.videos.filter((_: any, i: number) => i !== index),
    });
  };

  const removeAudio = () => {
    onUpdate({
      audioFile: null,
      mainAudio: undefined,
    });
  };

  const canProceed = data.videoFiles.length > 0 && data.videos.length > 0;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="section-title">STEP 1: VIDEO & AUDIO INPUT</h2>
        <p className="text-muted-foreground mb-6">
          Upload your video files and optional audio to replace the video's original audio.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Video Upload */}
        <Card className="p-6 bg-card border-border">
          <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
            VIDEO FILES
          </h3>
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={handleVideoDrop}
            className="drag-drop-zone mb-4"
          >
            {uploading ? (
              <>
                <Loader2 className="mx-auto mb-2 text-accent animate-spin" size={32} />
                <p className="text-sm font-mono">Uploading...</p>
              </>
            ) : (
              <>
                <Upload className="mx-auto mb-2 text-accent" size={32} />
                <p className="text-sm font-mono">Drag & drop .mp4, .mov, .webm files here</p>
                <p className="text-xs text-muted-foreground mt-2">Multiple files will be joined back-to-back</p>
              </>
            )}
          </div>

          {videoError && <div className="error-message mb-4">{videoError}</div>}

          {data.videoFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-mono text-muted-foreground uppercase">Files ({data.videoFiles.length})</p>
              {data.videoFiles.map((file: File, index: number) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                  <GripVertical size={16} className="text-muted-foreground" />
                  <span className="flex-1 text-sm truncate">{file.name}</span>
                  <button
                    onClick={() => removeVideo(index)}
                    className="p-1 hover:bg-muted rounded"
                    disabled={uploading}
                  >
                    <X size={16} className="text-destructive" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Audio Upload */}
        <Card className="p-6 bg-card border-border">
          <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
            MAIN AUDIO
          </h3>
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={handleAudioDrop}
            className="drag-drop-zone mb-4"
          >
            {uploading ? (
              <>
                <Loader2 className="mx-auto mb-2 text-accent animate-spin" size={32} />
                <p className="text-sm font-mono">Uploading...</p>
              </>
            ) : (
              <>
                <Upload className="mx-auto mb-2 text-accent" size={32} />
                <p className="text-sm font-mono">Drag & drop .mp3, .wav, .aac file here</p>
                <p className="text-xs text-muted-foreground mt-2">Replaces video audio (optional)</p>
              </>
            )}
          </div>

          {audioError && <div className="error-message mb-4">{audioError}</div>}

          {data.audioFile && (
            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded mb-4">
              <span className="flex-1 text-sm truncate">{data.audioFile.name}</span>
              <button
                onClick={removeAudio}
                className="p-1 hover:bg-muted rounded"
                disabled={uploading}
              >
                <X size={16} className="text-destructive" />
              </button>
            </div>
          )}

          {/* Keep Original Audio Toggle */}
          <div className="flex items-center gap-2 p-3 bg-muted/30 rounded">
            <Checkbox
              id="keepAudio"
              checked={data.keepOriginalAudio}
              onCheckedChange={(checked) =>
                onUpdate({ keepOriginalAudio: checked as boolean })
              }
              disabled={uploading}
            />
            <label htmlFor="keepAudio" className="text-sm cursor-pointer">
              Keep original video audio
            </label>
          </div>
        </Card>
      </div>

      {/* Navigation */}
      <div className="flex justify-end gap-4">
        <Button
          onClick={onNext}
          disabled={!canProceed || uploading}
          className="btn-primary"
        >
          NEXT: AUDIO MIXING →
        </Button>
      </div>
    </div>
  );
}
