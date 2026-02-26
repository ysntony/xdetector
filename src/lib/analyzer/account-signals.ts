import type { UserProfile, SignalResult } from "../types";

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function normalize(val: number, low: number, high: number): number {
  // Map val from [low, high] → [0, 100], clamp
  return clamp(((val - low) / (high - low)) * 100, 0, 100);
}

export function computeAccountSignals(
  profile: UserProfile,
  accountAgeDays: number
): SignalResult[] {
  const signals: SignalResult[] = [];

  // 1. tweet_rate: tweets per day — suspicious >50/day
  const tweetRate = accountAgeDays > 0 ? profile.tweetsCount / accountAgeDays : 0;
  signals.push({
    id: "tweet_rate",
    label: "Tweet Rate",
    value: tweetRate,
    score: normalize(tweetRate, 0, 100), // 100 tweets/day → 100 score
    weight: 0.3,
    description: "Average tweets per day since account creation",
    detail: `${tweetRate.toFixed(1)} tweets/day`,
  });

  // 2. has_default_avatar: binary
  signals.push({
    id: "has_default_avatar",
    label: "Default Avatar",
    value: profile.hasDefaultAvatar ? 1 : 0,
    score: profile.hasDefaultAvatar ? 100 : 0,
    weight: 0.2,
    description: "Account uses the default profile image",
    detail: profile.hasDefaultAvatar ? "Yes (suspicious)" : "No",
  });

  // 3. profile_completeness: 0-4 (bio, location, url, name≠username)
  let completeness = 0;
  if (profile.bio.trim().length > 0) completeness++;
  if (profile.location.trim().length > 0) completeness++;
  if (profile.url.trim().length > 0) completeness++;
  if (profile.name.toLowerCase() !== profile.username.toLowerCase()) completeness++;
  // Low completeness = more suspicious; 0 → 100, 4 → 0
  const completenessScore = ((4 - completeness) / 4) * 100;
  signals.push({
    id: "profile_completeness",
    label: "Profile Completeness",
    value: completeness,
    score: completenessScore,
    weight: 0.2,
    description: "How complete the profile info is (bio, location, URL, display name)",
    detail: `${completeness}/4 fields filled`,
  });

  // 4. account_age: suspicious <90 days
  signals.push({
    id: "account_age",
    label: "Account Age",
    value: accountAgeDays,
    // 0 days → 100, 90 days → ~0, linear
    score: clamp(((90 - accountAgeDays) / 90) * 100, 0, 100),
    weight: 0.15,
    description: "Age of the account in days — newer accounts are more suspicious",
    detail:
      accountAgeDays < 365
        ? `${accountAgeDays} days`
        : `${(accountAgeDays / 365).toFixed(1)} years`,
  });

  // 5. follower_ratio: followers / following — suspicious <0.1
  const ratio =
    profile.followingCount > 0 ? profile.followersCount / profile.followingCount : 0;
  // ratio 0 → 100 score, ratio 1.0 → 0 score
  const ratioScore = clamp(((1 - ratio) / 1) * 100, 0, 100);
  signals.push({
    id: "follower_ratio",
    label: "Follower Ratio",
    value: ratio,
    score: ratio >= 1 ? 0 : ratioScore,
    weight: 0.15,
    description: "Followers ÷ Following — very low ratio suggests bot-like behavior",
    detail: `${profile.followersCount.toLocaleString()} followers / ${profile.followingCount.toLocaleString()} following = ${ratio.toFixed(2)}`,
  });

  return signals;
}
