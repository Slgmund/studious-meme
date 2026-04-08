import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import StepIndicator from "@/components/StepIndicator";
import Step1Input from "@/components/steps/Step1Input";
import Step2Audio from "@/components/steps/Step2Audio";
import Step3Captions from "@/components/steps/Step3Captions";
import Step4Export from "@/components/steps/Step4Export";
import AutomationTab from "@/components/AutomationTab";

export type Step = 1 | 2 | 3 | 4;

export interface SessionData {
  videoFiles: File[];
  audioFile: File | null;
  bgmFile: File | null;
  videos: { file: File; fileKey: string }[];
  mainAudio?: { file: File; fileKey: string };
  bgm?: { file: File; fileKey: string };
  keepOriginalAudio: boolean;
  mainAudioVolume: number;
  bgmVolume: number;
  bgmFadeIn: boolean;
  bgmFadeOut: boolean;
  bgmStartOffset: number;
  captions: any[];
  captionStyle: any;
  quality: "standard" | "high";
  webhookUrl: string;
  currentJobId?: string;
}

export default function Home() {
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [showAutomation, setShowAutomation] = useState(false);
  const [sessionData, setSessionData] = useState<SessionData>({
    videoFiles: [],
    audioFile: null,
    bgmFile: null,
    videos: [],
    keepOriginalAudio: false,
    mainAudioVolume: 1.0,
    bgmVolume: 0.5,
    bgmFadeIn: false,
    bgmFadeOut: false,
    bgmStartOffset: 0,
    captions: [],
    captionStyle: { preset: "IMPACT" },
    quality: "standard",
    webhookUrl: "",
  });

  const updateSessionData = (updates: Partial<SessionData>) => {
    setSessionData(prev => ({ ...prev, ...updates }));
  };

  const steps = [
    { number: 1, label: "INPUT", completed: sessionData.videoFiles.length > 0 },
    { number: 2, label: "AUDIO", completed: sessionData.audioFile !== null },
    { number: 3, label: "CAPTIONS", completed: sessionData.captions.length > 0 },
    { number: 4, label: "EXPORT", completed: false },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header with Navigation */}
      <header className="border-b border-border bg-card">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-accent" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif", letterSpacing: "0.1em" }}>
              BURNCAP
            </h1>
            <p className="text-muted-foreground text-sm">Video Caption Tool</p>
          </div>
          <Button
            variant="outline"
            onClick={() => setShowAutomation(!showAutomation)}
            className="font-mono text-xs"
          >
            {showAutomation ? "EDITOR" : "AUTOMATION"}
          </Button>
        </div>

        {/* Step Indicator */}
        <StepIndicator steps={steps} currentStep={currentStep} onStepClick={(step) => setCurrentStep(step as Step)} />
      </header>

      {/* Main Content */}
      <main className="container py-8">
        {showAutomation ? (
          <AutomationTab />
        ) : (
          <div className="animate-fade-in">
            {currentStep === 1 && (
              <Step1Input
                data={sessionData}
                onUpdate={updateSessionData}
                onNext={() => setCurrentStep(2 as Step)}
              />
            )}
            {currentStep === 2 && (
              <Step2Audio
                data={sessionData}
                onUpdate={updateSessionData}
                onNext={() => setCurrentStep(3)}
                onPrev={() => setCurrentStep(1)}
              />
            )}
            {currentStep === 3 && (
              <Step3Captions
                data={sessionData}
                onUpdate={updateSessionData}
                onNext={() => setCurrentStep(4)}
                onPrev={() => setCurrentStep(2)}
              />
            )}
            {currentStep === 4 && (
              <Step4Export
                data={sessionData}
                onUpdate={updateSessionData}
                onPrev={() => setCurrentStep(3)}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-12">
        <div className="container py-6 text-center text-xs text-muted-foreground font-mono">
          <p>© 2026 BURNCAP — No sign-up required. Session-based file handling.</p>
        </div>
      </footer>
    </div>
  );
}
