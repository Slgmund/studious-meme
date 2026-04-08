import { Check } from "lucide-react";

interface Step {
  number: number;
  label: string;
  completed: boolean;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: number;
  onStepClick: (step: number) => void;
}

export default function StepIndicator({ steps, currentStep, onStepClick }: StepIndicatorProps) {
  return (
    <div className="bg-card border-t border-border px-4 py-4">
      <div className="container flex items-center justify-between gap-4">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center flex-1">
            {/* Step Badge */}
            <button
              onClick={() => onStepClick(step.number)}
              className={`
                flex items-center justify-center w-10 h-10 rounded-full font-mono text-sm font-bold
                transition-all hover:scale-110
                ${
                  step.number === currentStep
                    ? "bg-accent text-accent-foreground shadow-lg shadow-accent/50"
                    : step.completed
                    ? "bg-green-600 text-white"
                    : "bg-muted text-muted-foreground"
                }
              `}
            >
              {step.completed ? <Check size={16} /> : step.number}
            </button>

            {/* Label */}
            <div className="ml-3 flex flex-col">
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                Step {step.number}
              </span>
              <span className={`text-sm font-bold ${step.number === currentStep ? "text-accent" : "text-foreground"}`}>
                {step.label}
              </span>
            </div>

            {/* Connector Line */}
            {index < steps.length - 1 && (
              <div className="flex-1 h-0.5 bg-border mx-4" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
