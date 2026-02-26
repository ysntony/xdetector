"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp } from "lucide-react";
import { SignalRow } from "./SignalRow";
import type { SignalCategory as SignalCategoryType } from "@/lib/types";

interface SignalCategoryProps {
  category: SignalCategoryType;
  defaultOpen?: boolean;
}

function scoreToBadgeVariant(score: number) {
  if (score >= 75) return "destructive";
  if (score >= 50) return "secondary";
  return "outline";
}

function scoreToBadgeClass(score: number) {
  if (score >= 75) return "";
  if (score >= 50) return "text-amber-400 bg-amber-400/10 border-amber-400/20";
  return "text-green-400 bg-green-400/10 border-green-400/20";
}

export function SignalCategory({ category, defaultOpen = false }: SignalCategoryProps) {
  const [open, setOpen] = useState(defaultOpen);

  const variant = scoreToBadgeVariant(category.score);
  const badgeClass = scoreToBadgeClass(category.score);

  return (
    <Card className="bg-card/50 border-border/50 backdrop-blur">
      <CardHeader
        className="p-4 pb-3 cursor-pointer select-none"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-sm">{category.label}</h3>
            <span className="text-xs text-muted-foreground">
              ({Math.round(category.weight * 100)}% weight)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={variant as "destructive" | "secondary" | "outline"}
              className={`text-xs font-bold ${badgeClass}`}
            >
              {category.score}/100
            </Badge>
            {open ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        </div>
      </CardHeader>

      {open && (
        <CardContent className="px-4 pb-4 pt-0">
          <div className="divide-y divide-border/30">
            {category.signals.map((signal) => (
              <SignalRow key={signal.id} signal={signal} />
            ))}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
