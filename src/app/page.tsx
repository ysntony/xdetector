"use client";

import { useState } from "react";
import { SearchForm } from "@/components/SearchForm";
import { ProfileCard } from "@/components/ProfileCard";
import { ScoreGauge } from "@/components/ScoreGauge";
import { SignalCategory } from "@/components/SignalCategory";
import { TweetSample } from "@/components/TweetSample";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Bot, Twitter } from "lucide-react";
import type { AnalysisResult } from "@/lib/types";

type State =
  | { status: "idle" }
  | { status: "loading"; username: string }
  | { status: "done"; result: AnalysisResult }
  | { status: "error"; message: string };

export default function Home() {
  const [state, setState] = useState<State>({ status: "idle" });

  async function handleAnalyze(username: string) {
    setState({ status: "loading", username });
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ status: "error", message: data.error || "Analysis failed" });
        return;
      }
      // Deserialize dates
      data.analyzedAt = new Date(data.analyzedAt);
      data.profile.createdAt = new Date(data.profile.createdAt);
      data.sampleTweets = data.sampleTweets.map((t: { createdAt: string; [key: string]: unknown }) => ({
        ...t,
        createdAt: new Date(t.createdAt),
      }));
      setState({ status: "done", result: data });
    } catch {
      setState({ status: "error", message: "Network error. Please try again." });
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <div className="border-b border-border/40 bg-card/20 backdrop-blur sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            <span className="font-bold text-lg">xdetector</span>
            <span className="text-muted-foreground text-sm hidden sm:block">
              · X/Twitter AI Account Detector
            </span>
          </div>
          <SearchForm
            onSubmit={handleAnalyze}
            loading={state.status === "loading"}
          />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Idle state */}
        {state.status === "idle" && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] gap-6 text-center">
            <div className="rounded-full bg-primary/10 p-6">
              <Twitter className="h-12 w-12 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold mb-2">Detect AI-Operated Accounts</h1>
              <p className="text-muted-foreground max-w-md">
                Enter a Twitter/X username to analyze behavioral patterns, text signals,
                and account metadata. Powered by TikHub API + OpenRouter AI.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center text-sm text-muted-foreground">
              <span className="bg-card/50 border border-border/50 rounded-full px-3 py-1">
                ~200 tweets analyzed
              </span>
              <span className="bg-card/50 border border-border/50 rounded-full px-3 py-1">
                10 detection signals
              </span>
              <span className="bg-card/50 border border-border/50 rounded-full px-3 py-1">
                AI qualitative review
              </span>
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {state.status === "loading" && (
          <div className="space-y-4">
            <LoadingSkeleton username={state.username} />
          </div>
        )}

        {/* Error */}
        {state.status === "error" && (
          <div className="flex flex-col items-center justify-center min-h-[30vh] gap-4">
            <div className="rounded-full bg-destructive/10 p-4">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
            <div className="text-center">
              <p className="font-semibold">Analysis Failed</p>
              <p className="text-muted-foreground text-sm mt-1">{state.message}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {state.status === "done" && <ResultsView result={state.result} />}
      </div>
    </main>
  );
}

function ResultsView({ result }: { result: AnalysisResult }) {
  return (
    <div className="space-y-5">
      {/* Profile + Score row */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-start">
        <ProfileCard profile={result.profile} tweetCount={result.tweetCount} />
        <Card className="bg-card/50 border-border/50 backdrop-blur md:min-w-[200px]">
          <CardContent className="p-5 flex flex-col items-center">
            <ScoreGauge
              score={result.finalScore}
              verdict={result.verdict}
              verdictColor={result.verdictColor}
            />
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Analyzed {result.analyzedAt.toLocaleTimeString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Signal categories */}
      <div className="space-y-3">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider px-1">
          Detection Signals
        </h2>
        {result.categories.map((cat, i) => (
          <SignalCategory key={cat.id} category={cat} defaultOpen={i === 0} />
        ))}
      </div>

      {/* Claude analysis */}
      <Card className="bg-card/50 border-border/50 backdrop-blur">
        <CardHeader className="pb-3 p-4">
          <h2 className="font-semibold text-sm flex items-center gap-2">
            <Bot className="h-4 w-4" />
            AI Analysis
          </h2>
        </CardHeader>
        <CardContent className="px-4 pb-4 pt-0">
          <div className="max-h-80 overflow-y-auto">
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {result.claudeAnalysis}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Sample tweets */}
      {result.sampleTweets.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider px-1">
            Sample Tweets ({result.sampleTweets.length})
          </h2>
          <div className="max-h-[500px] overflow-y-auto pr-3">
            <TweetSample tweets={result.sampleTweets} />
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingSkeleton({ username }: { username: string }) {
  return (
    <>
      <p className="text-muted-foreground text-sm text-center">
        Analyzing @{username}… fetching profile and up to 200 tweets
      </p>
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-5">
            <div className="flex gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-border/30">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="text-center space-y-1">
                  <Skeleton className="h-4 w-12 mx-auto" />
                  <Skeleton className="h-3 w-10 mx-auto" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50 md:min-w-[200px]">
          <CardContent className="p-5 flex flex-col items-center gap-2">
            <Skeleton className="h-24 w-40" />
            <Skeleton className="h-5 w-32" />
          </CardContent>
        </Card>
      </div>
      {[...Array(3)].map((_, i) => (
        <Card key={i} className="bg-card/50 border-border/50">
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-16" />
            </div>
            {[...Array(3)].map((_, j) => (
              <Skeleton key={j} className="h-2 w-full" />
            ))}
          </CardContent>
        </Card>
      ))}
    </>
  );
}
