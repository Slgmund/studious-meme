import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { SessionData } from "@/pages/Home";

interface Step3CaptionsProps {
  data: SessionData;
  onUpdate: (updates: Partial<SessionData>) => void;
  onNext: () => void;
  onPrev: () => void;
}

const CAPTION_PRESETS = [
  { name: "IMPACT", desc: "All-caps, bold, hard black stroke, word-by-word pop" },
  { name: "GLOW", desc: "White text, thick neon glow, scale bounce per word" },
  { name: "STACK", desc: "Two lines max, yellow highlight box under active word" },
  { name: "SMASH", desc: "Each word slams in off-angle, outline only, aggressive" },
  { name: "CLEAN", desc: "Lowercase, thin font, centered, subtle fade-in" },
  { name: "CHAOS", desc: "Random size per word, mixed colors, jittery entrance" },
];

export default function Step3Captions({ data, onUpdate, onNext, onPrev }: Step3CaptionsProps) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string>("");
  const currentPreset = typeof data.captionStyle === "string" ? data.captionStyle : data.captionStyle?.preset || "IMPACT";

  const handleGenerateCaptions = async () => {
    if (!data.audioFile) {
      setError("No audio file provided");
      return;
    }

    setGenerating(true);
    setError("");

    try {
      const mockCaptions = [
        { text: "Welcome", startTime: 0, endTime: 1 },
        { text: "to", startTime: 1, endTime: 1.5 },
        { text: "BURNCAP", startTime: 1.5, endTime: 2.5 },
      ];
      onUpdate({ captions: mockCaptions });
    } catch (err) {
      setError("Failed to generate captions");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="section-title">STEP 3: CAPTIONS</h2>
        <p className="text-muted-foreground mb-6">
          Generate captions from audio and select a caption style. Preview each style on a mock vertical video frame.
        </p>
      </div>

      <Card className="p-6 bg-card border-border">
        <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
          TRANSCRIPTION
        </h3>
        <Button
          onClick={handleGenerateCaptions}
          disabled={generating || !data.audioFile}
          className="btn-primary w-full mb-4"
        >
          {generating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              GENERATING...
            </>
          ) : (
            "GENERATE CAPTIONS"
          )}
        </Button>
        {error && <div className="error-message">{error}</div>}
        {data.captions.length > 0 && (
          <div className="success-message">
            Generated {data.captions.length} caption segments
          </div>
        )}
      </Card>

      <Card className="p-6 bg-card border-border">
        <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
          CAPTION STYLE
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CAPTION_PRESETS.map((preset) => (
            <button
              key={preset.name}
              onClick={() => onUpdate({ captionStyle: { preset: preset.name } })}
              className={`p-4 rounded border-2 transition-all text-left ${
                currentPreset === preset.name
                  ? "border-accent bg-accent/10"
                  : "border-border hover:border-accent/50"
              }`}
            >
              <p className="font-bold text-accent" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
                {preset.name}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{preset.desc}</p>

              <div className="mock-video-frame mt-3 h-32">
                <div
                  className="text-center"
                  style={{
                    fontFamily: preset.name === "CLEAN" ? "monospace" : "'Bebas Neue', 'Barlow Condensed', sans-serif",
                    fontSize: preset.name === "CLEAN" ? "12px" : "18px",
                    textTransform: preset.name === "IMPACT" ? "uppercase" : preset.name === "CLEAN" ? "lowercase" : "none",
                    fontWeight: preset.name === "CLEAN" ? "normal" : "bold",
                    textShadow:
                      preset.name === "IMPACT"
                        ? "2px 2px 4px rgba(0,0,0,1)"
                        : preset.name === "GLOW"
                        ? "0 0 10px #ffdf00"
                        : "none",
                  }}
                >
                  {preset.name === "STACK" && (
                    <div style={{ backgroundColor: "#ffdf00", color: "#000", padding: "4px" }}>
                      CAPTION
                    </div>
                  )}
                  {preset.name !== "STACK" && preset.name}
                </div>
              </div>
            </button>
          ))}
        </div>

        <Button variant="outline" className="w-full mt-4">
          CUSTOM STYLE EDITOR
        </Button>
      </Card>

      <div className="flex justify-between gap-4">
        <Button onClick={onPrev} className="btn-secondary">
          ← PREV: AUDIO
        </Button>
        <Button onClick={onNext} disabled={data.captions.length === 0} className="btn-primary">
          NEXT: EXPORT →
        </Button>
      </div>
    </div>
  );
}
