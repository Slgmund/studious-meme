import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Upload, X, Loader2 } from "lucide-react";
import { SessionData } from "@/pages/Home";
import { trpc } from "@/lib/trpc";

interface Step2AudioProps {
  data: SessionData;
  onUpdate: (updates: Partial<SessionData>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step2Audio({ data, onUpdate, onNext, onPrev }: Step2AudioProps) {
  const [bgmError, setBgmError] = useState<string>("");
  const [uploading, setUploading] = useState(false);

  const uploadBGMMutation = trpc.files.uploadBGM.useMutation();

  const handleBGMDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f =>
      ["audio/mpeg", "audio/wav", "audio/aac"].includes(f.type)
    );
    if (files.length === 0) {
      setBgmError("Only .mp3, .wav, and .aac files are supported");
      return;
    }
    if (files.length > 1) {
      setBgmError("Only one background music file is allowed");
      return;
    }
    setBgmError("");
    setUploading(true);

    try {
      const file = files[0];
      const result = await uploadBGMMutation.mutateAsync({
        fileName: file.name,
        fileSize: file.size,
      });

      onUpdate({
        bgmFile: file,
        bgm: {
          file,
          fileKey: result.fileKey,
        },
      });
    } catch (err) {
      setBgmError("Failed to upload background music. Please try again.");
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const removeBGM = () => {
    onUpdate({
      bgmFile: null,
      bgm: undefined,
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="section-title">STEP 2: AUDIO MIXING</h2>
        <p className="text-muted-foreground mb-6">
          Mix your main audio with background music, adjust volumes, and set fade effects.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Background Music Upload */}
        <Card className="p-6 bg-card border-border">
          <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
            BACKGROUND MUSIC
          </h3>
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={handleBGMDrop}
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
                <p className="text-xs text-muted-foreground mt-2">Optional background music layer</p>
              </>
            )}
          </div>

          {bgmError && <div className="error-message mb-4">{bgmError}</div>}

          {data.bgmFile && (
            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded mb-4">
              <span className="flex-1 text-sm truncate">{data.bgmFile.name}</span>
              <button
                onClick={removeBGM}
                className="p-1 hover:bg-muted rounded"
                disabled={uploading}
              >
                <X size={16} className="text-destructive" />
              </button>
            </div>
          )}

          {/* BGM Offset */}
          {data.bgmFile && (
            <div className="space-y-2">
              <label className="label-mono">BGM Start Offset (seconds)</label>
              <Input
                type="number"
                min="0"
                step="0.1"
                value={data.bgmStartOffset}
                onChange={(e) => onUpdate({ bgmStartOffset: parseFloat(e.target.value) || 0 })}
                className="input-field"
                disabled={uploading}
              />
            </div>
          )}
        </Card>

        {/* Audio Controls */}
        <Card className="p-6 bg-card border-border">
          <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
            AUDIO CONTROLS
          </h3>

          {/* Main Audio Volume */}
          <div className="space-y-3 mb-6">
            <div className="flex justify-between items-center">
              <label className="label-mono">Main Audio Volume</label>
              <span className="text-sm font-mono">{Math.round(data.mainAudioVolume * 100)}%</span>
            </div>
            <Slider
              value={[data.mainAudioVolume]}
              onValueChange={(value) => onUpdate({ mainAudioVolume: value[0] })}
              min={0}
              max={1}
              step={0.05}
              disabled={uploading}
            />
          </div>

          {/* BGM Volume */}
          {data.bgmFile && (
            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center">
                <label className="label-mono">BGM Volume</label>
                <span className="text-sm font-mono">{Math.round(data.bgmVolume * 100)}%</span>
              </div>
              <Slider
                value={[data.bgmVolume]}
                onValueChange={(value) => onUpdate({ bgmVolume: value[0] })}
                min={0}
                max={1}
                step={0.05}
                disabled={uploading}
              />
            </div>
          )}

          {/* BGM Effects */}
          {data.bgmFile && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 bg-muted/30 rounded">
                <Checkbox
                  id="bgmFadeIn"
                  checked={data.bgmFadeIn}
                  onCheckedChange={(checked) => onUpdate({ bgmFadeIn: checked as boolean })}
                  disabled={uploading}
                />
                <label htmlFor="bgmFadeIn" className="text-sm cursor-pointer">
                  Fade in BGM
                </label>
              </div>
              <div className="flex items-center gap-2 p-3 bg-muted/30 rounded">
                <Checkbox
                  id="bgmFadeOut"
                  checked={data.bgmFadeOut}
                  onCheckedChange={(checked) => onUpdate({ bgmFadeOut: checked as boolean })}
                  disabled={uploading}
                />
                <label htmlFor="bgmFadeOut" className="text-sm cursor-pointer">
                  Fade out BGM
                </label>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Navigation */}
      <div className="flex justify-between gap-4">
        <Button onClick={onPrev} disabled={uploading} className="btn-secondary">
          ← PREV: INPUT
        </Button>
        <Button onClick={onNext} disabled={uploading} className="btn-primary">
          NEXT: CAPTIONS →
        </Button>
      </div>
    </div>
  );
}
