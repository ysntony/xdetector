import { NextRequest, NextResponse } from "next/server";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import {
  fetchUserProfile,
  fetchUserTimeline,
  normalizeProfile,
  normalizeTweet,
} from "@/lib/tikhub";
import { computeAccountSignals } from "@/lib/analyzer/account-signals";
import { computeBehaviorSignals } from "@/lib/analyzer/behavior-signals";
import { computeTextSignals } from "@/lib/analyzer/text-signals";
import { buildCategories, computeFinalScore, scoreToVerdict } from "@/lib/analyzer/scorer";
import { checkRateLimit } from "@/lib/rate-limiter";
import type { AnalysisResult, AnalyzeRequest } from "@/lib/types";

export const maxDuration = 60;

const usernameRegex = /^[a-zA-Z0-9_]{1,15}$/;

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again in an hour." },
      { status: 429 }
    );
  }

  let body: AnalyzeRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { username } = body;
  if (!username || !usernameRegex.test(username)) {
    return NextResponse.json(
      { error: "Invalid username. Must be 1-15 alphanumeric/underscore characters." },
      { status: 400 }
    );
  }

  try {
    // 1. Fetch profile + timeline
    const [rawProfile, rawTweets] = await Promise.all([
      fetchUserProfile(username),
      fetchUserTimeline(username, 200),
    ]);

    const profile = normalizeProfile(rawProfile);
    const tweets = rawTweets.map(normalizeTweet);

    // 2. Compute account age
    const accountAgeDays = Math.max(
      1,
      Math.floor((Date.now() - profile.createdAt.getTime()) / (1000 * 60 * 60 * 24))
    );

    // 3. Compute signals
    const accountSignals = computeAccountSignals(profile, accountAgeDays);
    const behaviorSignals = computeBehaviorSignals(tweets);
    const textSignals = computeTextSignals(tweets);

    // 4. Build categories + final score
    const categories = buildCategories(accountSignals, behaviorSignals, textSignals);
    const finalScore = computeFinalScore(categories);
    const { verdict, verdictColor } = scoreToVerdict(finalScore);

    // 5. Claude qualitative analysis
    const nonRtTweets = tweets.filter((t) => !t.isRetweet);
    const sampleTweets50 = nonRtTweets.slice(0, 50);
    const tweetsCorpus = sampleTweets50
      .map((t, i) => `[${i + 1}] ${t.text}`)
      .join("\n");

    const tweetRateSig = accountSignals.find((s) => s.id === "tweet_rate");
    const intervalSig = behaviorSignals.find((s) => s.id === "posting_interval_std");
    const retweetSig = behaviorSignals.find((s) => s.id === "retweet_ratio");
    const ttrSig = textSignals.find((s) => s.id === "type_token_ratio");
    const sourceSig = behaviorSignals.find((s) => s.id === "source_diversity");

    const statsBlock = [
      `Account age: ${accountAgeDays} days`,
      `Tweet rate: ${tweetRateSig?.detail || "N/A"}`,
      `Retweet ratio: ${retweetSig?.detail || "N/A"}`,
      `Posting interval std dev: ${intervalSig?.detail || "N/A"}`,
      `Type-token ratio: ${ttrSig?.detail || "N/A"}`,
      `Client diversity: ${sourceSig?.detail || "N/A"}`,
      `Total tweets analyzed: ${tweets.length}`,
    ].join("\n");

    const openrouter = createOpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    });

    let claudeAnalysis = "";
    try {
      const { text } = await generateText({
        model: openrouter("anthropic/claude-sonnet-4.6"),
        maxOutputTokens: 800,
        prompt: `You are an expert at detecting AI-operated and bot-run social media accounts.

Analyze the following Twitter/X account (@${username}) for signs of AI or bot operation.

ACCOUNT STATS:
${statsBlock}

RECENT TWEETS (up to 50, non-retweets):
${tweetsCorpus || "(no original tweets found)"}

Provide a concise analysis covering:
1. Writing style — does it feel human or templated/generated?
2. Content diversity — varied topics and perspectives, or repetitive?
3. Emotional authenticity — genuine reactions, humor, personality?
4. AI-typical patterns — formulaic phrasing, excessive positivity, unnatural consistency?
5. Overall verdict: LOW / MEDIUM / HIGH likelihood of AI/bot operation

Be direct and specific. Reference actual tweets as evidence. Keep your response under 600 words.`,
      });
      claudeAnalysis = text;
    } catch (err) {
      claudeAnalysis = `Claude analysis unavailable: ${err instanceof Error ? err.message : "unknown error"}`;
    }

    // 6. Sample tweets for UI (20 most recent non-RT)
    const sampleTweets = nonRtTweets.slice(0, 20);

    const result: AnalysisResult = {
      profile,
      sampleTweets,
      categories,
      finalScore,
      verdict,
      verdictColor,
      claudeAnalysis,
      analyzedAt: new Date(),
      tweetCount: tweets.length,
    };

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
