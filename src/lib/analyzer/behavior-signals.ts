import type { NormalizedTweet, SignalResult } from "../types";

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

function shannonEntropy(values: number[]): number {
  // values are counts or frequencies; computes entropy in bits
  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  return values
    .filter((v) => v > 0)
    .reduce((entropy, v) => {
      const p = v / total;
      return entropy - p * Math.log2(p);
    }, 0);
}

function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 && setB.size === 0) return 1;
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
}

function getShingles(text: string, k = 3): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const shingles = new Set<string>();
  for (let i = 0; i <= words.length - k; i++) {
    shingles.add(words.slice(i, i + k).join(" "));
  }
  return shingles;
}

export function computeBehaviorSignals(tweets: NormalizedTweet[]): SignalResult[] {
  const signals: SignalResult[] = [];

  if (tweets.length === 0) {
    return getEmptySignals();
  }

  const sortedTweets = [...tweets].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );

  // 1. posting_interval_std: std dev of gaps between tweets in minutes
  // Suspicious <5 min std dev (very regular posting)
  const intervals: number[] = [];
  for (let i = 1; i < sortedTweets.length; i++) {
    const gapMs = sortedTweets[i].createdAt.getTime() - sortedTweets[i - 1].createdAt.getTime();
    intervals.push(gapMs / (1000 * 60)); // convert to minutes
  }
  const intervalStd = stdDev(intervals);
  // std dev <5 min → 100 score, >60 min → 0 score
  const intervalScore = clamp(((60 - intervalStd) / 60) * 100, 0, 100);
  const avgInterval = intervals.length > 0
    ? intervals.reduce((a, b) => a + b, 0) / intervals.length
    : 0;
  signals.push({
    id: "posting_interval_std",
    label: "Posting Regularity",
    value: intervalStd,
    score: intervalScore,
    weight: 0.25,
    description: "Standard deviation of time gaps between posts — very regular cadence suggests automation",
    detail: `σ=${intervalStd.toFixed(1)} min (avg gap: ${avgInterval.toFixed(0)} min)`,
  });

  // 2. retweet_ratio: retweets / total — suspicious >0.8
  const retweetCount = tweets.filter((t) => t.isRetweet).length;
  const retweetRatio = tweets.length > 0 ? retweetCount / tweets.length : 0;
  // 0.8 ratio → 100 score, 0 → 0 score
  const retweetScore = clamp((retweetRatio / 0.8) * 100, 0, 100);
  signals.push({
    id: "retweet_ratio",
    label: "Retweet Ratio",
    value: retweetRatio,
    score: retweetScore,
    weight: 0.2,
    description: "Fraction of activity that is retweets — heavy retweet accounts have less original content",
    detail: `${(retweetRatio * 100).toFixed(0)}% retweets (${retweetCount}/${tweets.length})`,
  });

  // 3. source_diversity: number of unique clients — 1 client is suspicious, 5+ is human-like
  const sources = tweets.map((t) => t.source).filter(Boolean);
  const uniqueSources = new Set(sources);
  const sourceCount = uniqueSources.size;
  // 1 client → 90 (RED: likely automated), 2 clients → 45 (GREEN: normal desktop+mobile),
  // 3+ clients → 0 (GREEN: clearly diverse)
  const sourceScore = clamp((3 - sourceCount) * 45, 0, 100);
  signals.push({
    id: "source_diversity",
    label: "Client Diversity",
    value: sourceCount,
    score: sourceScore,
    weight: 0.2,
    description: "Number of unique posting clients — using only 1 client suggests automation; desktop + mobile (2) is normal human behavior",
    detail: `${sourceCount} unique client${sourceCount !== 1 ? "s" : ""} (${[...uniqueSources].slice(0, 3).join(", ")})`,
  });

  // 4. posting_hour_entropy: Shannon entropy of 24-bucket distribution
  // Suspicious <1.5 bits (concentrated in few hours)
  const hourCounts = new Array(24).fill(0);
  for (const tweet of tweets) {
    hourCounts[tweet.createdAt.getUTCHours()]++;
  }
  const hourEntropy = shannonEntropy(hourCounts);
  // entropy <1.5 bits → 100 score, >3.5 bits → 0 score
  const entropyScore = clamp(((3.5 - hourEntropy) / (3.5 - 1.5)) * 100, 0, 100);
  signals.push({
    id: "posting_hour_entropy",
    label: "Posting Hour Entropy",
    value: hourEntropy,
    score: entropyScore,
    weight: 0.2,
    description: "Shannon entropy of posting times by hour — humans post at varied times, bots often cluster",
    detail: `${hourEntropy.toFixed(2)} bits (max: ${Math.log2(24).toFixed(2)})`,
  });

  // 5. content_duplication: average pairwise Jaccard shingle similarity
  // Suspicious >0.3 (very repetitive content)
  const nonRtTweets = tweets.filter((t) => !t.isRetweet && t.text.length > 20);
  let dupScore = 0;
  let avgSimilarity = 0;
  if (nonRtTweets.length >= 2) {
    const sampleSize = Math.min(nonRtTweets.length, 30); // cap for performance
    const sample = nonRtTweets.slice(0, sampleSize);
    const shingleSets = sample.map((t) => getShingles(t.text));
    let totalSim = 0;
    let pairCount = 0;
    for (let i = 0; i < shingleSets.length; i++) {
      for (let j = i + 1; j < shingleSets.length; j++) {
        totalSim += jaccardSimilarity(shingleSets[i], shingleSets[j]);
        pairCount++;
      }
    }
    avgSimilarity = pairCount > 0 ? totalSim / pairCount : 0;
    dupScore = clamp((avgSimilarity / 0.3) * 100, 0, 100);
  }
  signals.push({
    id: "content_duplication",
    label: "Content Duplication",
    value: avgSimilarity,
    score: dupScore,
    weight: 0.15,
    description: "Average pairwise text similarity via Jaccard shingles — repetitive content suggests automation",
    detail: `avg similarity: ${(avgSimilarity * 100).toFixed(1)}%`,
  });

  return signals;
}

function getEmptySignals(): SignalResult[] {
  const ids = [
    { id: "posting_interval_std", label: "Posting Regularity", weight: 0.25 },
    { id: "retweet_ratio", label: "Retweet Ratio", weight: 0.2 },
    { id: "source_diversity", label: "Client Diversity", weight: 0.2 },
    { id: "posting_hour_entropy", label: "Posting Hour Entropy", weight: 0.2 },
    { id: "content_duplication", label: "Content Duplication", weight: 0.15 },
  ];
  return ids.map((s) => ({
    ...s,
    value: 0,
    score: 0,
    description: "",
    detail: "No data",
  }));
}
