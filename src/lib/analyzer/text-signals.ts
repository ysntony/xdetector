import type { NormalizedTweet, SignalResult } from "../types";

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function shannonEntropy(values: number[]): number {
  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  return values
    .filter((v) => v > 0)
    .reduce((entropy, v) => {
      const p = v / total;
      return entropy - p * Math.log2(p);
    }, 0);
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

export function computeTextSignals(tweets: NormalizedTweet[]): SignalResult[] {
  const nonRtTweets = tweets.filter((t) => !t.isRetweet);

  if (nonRtTweets.length === 0) {
    return getEmptySignals();
  }

  const signals: SignalResult[] = [];

  // 1. type_token_ratio: unique words / total words — suspicious <0.3
  const allWords: string[] = nonRtTweets.flatMap((t) => t.words);
  const uniqueWords = new Set(allWords);
  const ttr = allWords.length > 0 ? uniqueWords.size / allWords.length : 0;
  // TTR <0.3 → 100 score, >0.7 → 0 score
  const ttrScore = clamp(((0.7 - ttr) / (0.7 - 0.3)) * 100, 0, 100);
  signals.push({
    id: "type_token_ratio",
    label: "Vocabulary Diversity (TTR)",
    value: ttr,
    score: ttrScore,
    weight: 0.3,
    description: "Unique words ÷ total words — low TTR means repetitive vocabulary typical of bots",
    detail: `${uniqueWords.size} unique / ${allWords.length} total = ${(ttr * 100).toFixed(1)}% TTR`,
  });

  // 2. hashtag_density: avg hashtags per tweet — suspicious >3.0
  const avgHashtags =
    nonRtTweets.reduce((sum, t) => sum + t.hashtagCount, 0) / nonRtTweets.length;
  // 3+ hashtags → 100 score, 0 → 0 score
  const hashtagScore = clamp((avgHashtags / 3.0) * 100, 0, 100);
  signals.push({
    id: "hashtag_density",
    label: "Hashtag Density",
    value: avgHashtags,
    score: hashtagScore,
    weight: 0.2,
    description: "Average hashtags per tweet — spammy bots over-use hashtags for visibility",
    detail: `${avgHashtags.toFixed(2)} hashtags/tweet`,
  });

  // 3. url_density: avg URLs per tweet — suspicious >1.5
  const avgUrls =
    nonRtTweets.reduce((sum, t) => sum + t.urlCount, 0) / nonRtTweets.length;
  // 1.5+ URLs → 100 score, 0 → 0 score
  const urlScore = clamp((avgUrls / 1.5) * 100, 0, 100);
  signals.push({
    id: "url_density",
    label: "URL Density",
    value: avgUrls,
    score: urlScore,
    weight: 0.2,
    description: "Average URLs per tweet — spam bots frequently post links",
    detail: `${avgUrls.toFixed(2)} URLs/tweet`,
  });

  // 4. avg_length_std: std dev of character counts — suspicious <10
  const charCounts = nonRtTweets.map((t) => t.charCount);
  const lengthStd = stdDev(charCounts);
  // std dev <10 → 100 score, >50 → 0 score
  const lengthStdScore = clamp(((50 - lengthStd) / (50 - 10)) * 100, 0, 100);
  const avgLength = charCounts.reduce((a, b) => a + b, 0) / charCounts.length;
  signals.push({
    id: "avg_length_std",
    label: "Length Variability",
    value: lengthStd,
    score: lengthStdScore,
    weight: 0.15,
    description: "Standard deviation of tweet lengths — bots tend to produce very uniform-length content",
    detail: `σ=${lengthStd.toFixed(0)} chars (avg: ${avgLength.toFixed(0)})`,
  });

  // 5. vocabulary_entropy: Shannon entropy of word frequencies — suspicious <2.0
  const wordFreq: Record<string, number> = {};
  for (const word of allWords) {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  }
  const freqValues = Object.values(wordFreq);
  const vocabEntropy = shannonEntropy(freqValues);
  // entropy <2.0 → 100 score, >6.0 → 0 score
  const vocabEntropyScore = clamp(((6.0 - vocabEntropy) / (6.0 - 2.0)) * 100, 0, 100);
  signals.push({
    id: "vocabulary_entropy",
    label: "Vocabulary Entropy",
    value: vocabEntropy,
    score: vocabEntropyScore,
    weight: 0.15,
    description: "Shannon entropy of word frequency distribution — low entropy means repetitive language",
    detail: `${vocabEntropy.toFixed(2)} bits (${Object.keys(wordFreq).length} unique words)`,
  });

  return signals;
}

function getEmptySignals(): SignalResult[] {
  const ids = [
    { id: "type_token_ratio", label: "Vocabulary Diversity (TTR)", weight: 0.3 },
    { id: "hashtag_density", label: "Hashtag Density", weight: 0.2 },
    { id: "url_density", label: "URL Density", weight: 0.2 },
    { id: "avg_length_std", label: "Length Variability", weight: 0.15 },
    { id: "vocabulary_entropy", label: "Vocabulary Entropy", weight: 0.15 },
  ];
  return ids.map((s) => ({
    ...s,
    value: 0,
    score: 0,
    description: "",
    detail: "No data",
  }));
}
