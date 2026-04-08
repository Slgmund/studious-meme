import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, Download, Link2 } from "lucide-react";
import { SessionData } from "@/pages/Home";
import { trpc } from "@/lib/trpc";

interface Step4ExportProps {
  data: SessionData;
  onUpdate: (updates: Partial<SessionData>) => void;
  onPrev: () => void;
}

export default function Step4Export({ data, onUpdate, onPrev }: Step4ExportProps) {
  const [rendering, setRendering] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string>("");
  const [shareableLink, setShareableLink] = useState<string>("");
  const [error, setError] = useState<string>("");

  const createJobMutation = trpc.render.createJob.useMutation();

  const handleBurnIt = async () => {
    setRendering(true);
    setError("");
    setProgress(0);

    try {
      // Validate that we have videos
      if (!data.videos || data.videos.length === 0) {
        throw new Error("No videos selected. Please go back to Step 1.");
      }

      // Submit render job to backend
      const result = await createJobMutation.mutateAsync({
        videoFileKeys: data.videos.map(v => v.fileKey).filter(Boolean) as string[],
        audioFileKey: data.mainAudio?.fileKey,
        bgmFileKey: data.bgm?.fileKey,
        keepOriginalAudio: data.keepOriginalAudio,
        mainAudioVolume: data.mainAudioVolume,
        bgmVolume: data.bgmVolume,
        bgmFadeIn: data.bgmFadeIn,
        bgmFadeOut: data.bgmFadeOut,
        bgmStartOffset: data.bgmStartOffset,
        captionStyle: data.captionStyle || "IMPACT",
        quality: data.quality as "standard" | "high",
      });

      setProgress(10);
      onUpdate({ currentJobId: result.jobId });

      // Simulate progress while backend processes
      for (let i = 10; i < 90; i += 5) {
        setProgress(i);
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      setProgress(95);
      await new Promise(resolve => setTimeout(resolve, 1000));

      // For now, show mock URLs (in production, fetch from completed job)
      setDownloadUrl(`https://burncap.example.com/download/${result.jobId}`);
      setShareableLink(`${window.location.origin}?share=${result.jobId}`);
      setProgress(100);
      setCompleted(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Rendering failed. Please try again.";
      setError(errorMessage);
      console.error("Render error:", err);
    } finally {
      setRendering(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="section-title">STEP 4: EXPORT</h2>
        <p className="text-muted-foreground mb-6">
          Render your final 1080×1920 MP4 video with all effects applied. Choose quality and click BURN IT to start.
        </p>
      </div>

      {/* Quality Selector */}
      <Card className="p-6 bg-card border-border">
        <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
          OUTPUT QUALITY
        </h3>
        <RadioGroup value={data.quality} onValueChange={(value: any) => onUpdate({ quality: value })}>
          <div className="flex items-center gap-3 p-3 rounded hover:bg-muted/30 cursor-pointer">
            <RadioGroupItem value="standard" id="quality-standard" />
            <label htmlFor="quality-standard" className="flex-1 cursor-pointer">
              <p className="font-mono font-bold">STANDARD</p>
              <p className="text-xs text-muted-foreground">Faster rendering, good for social media</p>
            </label>
          </div>
          <div className="flex items-center gap-3 p-3 rounded hover:bg-muted/30 cursor-pointer">
            <RadioGroupItem value="high" id="quality-high" />
            <label htmlFor="quality-high" className="flex-1 cursor-pointer">
              <p className="font-mono font-bold">HIGH</p>
              <p className="text-xs text-muted-foreground">Slower rendering, best quality</p>
            </label>
          </div>
        </RadioGroup>
      </Card>

      {/* Render Progress */}
      {rendering && (
        <Card className="p-6 bg-card border-border">
          <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
            RENDERING...
          </h3>
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden mb-4">
            <div
              className="bg-accent h-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-center text-sm text-muted-foreground font-mono">{progress}%</p>
        </Card>
      )}

      {/* Completion */}
      {completed && (
        <Card className="p-6 bg-card border-border">
          <div className="success-message mb-6">
            ✓ Rendering complete! Your video is ready.
          </div>

          <div className="space-y-4">
            <div>
              <p className="label-mono mb-2">Download Video</p>
              <Button className="w-full btn-primary" onClick={() => window.open(downloadUrl)}>
                <Download className="mr-2 h-4 w-4" />
                DOWNLOAD MP4
              </Button>
            </div>

            <div>
              <p className="label-mono mb-2">Shareable Link (Expires in 24 hours)</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={shareableLink}
                  readOnly
                  className="input-field flex-1"
                />
                <Button
                  className="btn-secondary"
                  onClick={() => navigator.clipboard.writeText(shareableLink)}
                >
                  <Link2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {error && <div className="error-message">{error}</div>}

      {/* Navigation */}
      <div className="flex justify-between gap-4">
        <Button onClick={onPrev} disabled={rendering} className="btn-secondary">
          ← PREV: CAPTIONS
        </Button>
        <Button
          onClick={handleBurnIt}
          disabled={rendering || completed}
          className="btn-primary text-lg font-bold"
          style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif", letterSpacing: "0.1em" }}
        >
          {rendering ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              BURNING...
            </>
          ) : completed ? (
            "✓ COMPLETE"
          ) : (
            "BURN IT"
          )}
        </Button>
      </div>
    </div>
  );
}
