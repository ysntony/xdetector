import type { SignalResult, SignalCategory, Verdict } from "../types";

export function computeCategoryScore(signals: SignalResult[]): number {
  const totalWeight = signals.reduce((sum, s) => sum + s.weight, 0);
  if (totalWeight === 0) return 0;
  const weighted = signals.reduce((sum, s) => sum + s.score * s.weight, 0);
  return Math.round(weighted / totalWeight);
}

export function computeFinalScore(categories: SignalCategory[]): number {
  const totalWeight = categories.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight === 0) return 0;
  const weighted = categories.reduce((sum, c) => sum + c.score * c.weight, 0);
  return Math.round(weighted / totalWeight);
}

export function scoreToVerdict(score: number): {
  verdict: Verdict;
  verdictColor: "green" | "amber" | "red";
} {
  if (score >= 75) return { verdict: "Likely AI-operated", verdictColor: "red" };
  if (score >= 50) return { verdict: "Suspicious", verdictColor: "amber" };
  return { verdict: "Likely Human", verdictColor: "green" };
}

export function buildCategories(
  accountSignals: SignalResult[],
  behaviorSignals: SignalResult[],
  textSignals: SignalResult[]
): SignalCategory[] {
  const accountCategory: SignalCategory = {
    id: "account",
    label: "Account Metadata",
    weight: 0.25,
    score: computeCategoryScore(accountSignals),
    signals: accountSignals,
  };

  const behaviorCategory: SignalCategory = {
    id: "behavior",
    label: "Behavioral Patterns",
    weight: 0.4,
    score: computeCategoryScore(behaviorSignals),
    signals: behaviorSignals,
  };

  const textCategory: SignalCategory = {
    id: "text",
    label: "Text & Content",
    weight: 0.35,
    score: computeCategoryScore(textSignals),
    signals: textSignals,
  };

  return [behaviorCategory, textCategory, accountCategory];
}
