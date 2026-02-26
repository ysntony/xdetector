import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info } from "lucide-react";
import type { SignalResult } from "@/lib/types";

interface SignalRowProps {
  signal: SignalResult;
}

function scoreToColor(score: number): string {
  if (score >= 75) return "text-red-400";
  if (score >= 50) return "text-amber-400";
  return "text-green-400";
}

function scoreToProgressColor(score: number): string {
  if (score >= 75) return "[&>div]:bg-red-500";
  if (score >= 50) return "[&>div]:bg-amber-500";
  return "[&>div]:bg-green-500";
}

export function SignalRow({ signal }: SignalRowProps) {
  return (
    <div className="flex flex-col gap-1.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-medium truncate">{signal.label}</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-3.5 w-3.5 text-muted-foreground shrink-0 cursor-help" />
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[200px] text-xs">
              {signal.description}
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-muted-foreground">{signal.detail}</span>
          <span className={`text-sm font-bold tabular-nums w-8 text-right ${scoreToColor(signal.score)}`}>
            {Math.round(signal.score)}
          </span>
        </div>
      </div>
      <Progress
        value={signal.score}
        className={`h-1.5 bg-muted/30 ${scoreToProgressColor(signal.score)}`}
      />
    </div>
  );
}
