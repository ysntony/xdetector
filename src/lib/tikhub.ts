import type {
  TikHubProfileResponse,
  TikHubTimelineResponse,
  TikHubTweet,
  UserProfile,
  NormalizedTweet,
} from "./types";

const BASE_URL = "https://api.tikhub.io";

function getHeaders(): HeadersInit {
  const key = process.env.TIKHUB_API_KEY;
  if (!key) throw new Error("TIKHUB_API_KEY is not set");
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

// ===== API Calls =====

export async function fetchUserProfile(username: string): Promise<TikHubProfileResponse> {
  const url = `${BASE_URL}/api/v1/twitter/web/fetch_user_profile?screen_name=${encodeURIComponent(username)}`;
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) {
    throw new Error(`TikHub API error: ${res.status} ${res.statusText}`);
  }
  const data: TikHubProfileResponse = await res.json();
  if (data.data?.status === "notfound") {
    throw new Error(`User @${username} not found`);
  }
  return data;
}

export async function fetchUserTimeline(
  username: string,
  maxTweets = 200
): Promise<TikHubTweet[]> {
  const tweets: TikHubTweet[] = [];
  let cursor: string | undefined;
  let page = 0;
  const maxPages = 10;

  while (tweets.length < maxTweets && page < maxPages) {
    const params = new URLSearchParams({ screen_name: username, count: "20" });
    if (cursor) params.set("cursor", cursor);

    const url = `${BASE_URL}/api/v1/twitter/web/fetch_user_post_tweet?${params}`;
    const res = await fetch(url, { headers: getHeaders() });

    if (!res.ok) {
      throw new Error(`TikHub API error: ${res.status} ${res.statusText}`);
    }

    const data: TikHubTimelineResponse = await res.json();

    if (!data.data?.timeline?.length) break;

    tweets.push(...data.data.timeline);

    if (!data.data.next_cursor) break;
    cursor = data.data.next_cursor;
    page++;
  }

  return tweets.slice(0, maxTweets);
}

// ===== Normalizers =====

function extractSourceClient(sourceHtml: string): string {
  const match = sourceHtml.match(/>([^<]+)</);
  return match ? match[1].trim() : sourceHtml;
}

function countEmojis(text: string): number {
  const emojiRegex = /\p{Emoji_Presentation}|\p{Extended_Pictographic}/gu;
  return (text.match(emojiRegex) || []).length;
}

function extractWords(text: string): string[] {
  const cleaned = text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/@\w+/g, "")
    .replace(/#\w+/g, "")
    .replace(/RT\s+/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ");
  return cleaned.split(/\s+/).filter((w) => w.length > 0);
}

function extractHashtagText(tag: { text?: string; tag?: string } | string): string {
  if (typeof tag === "string") return tag.toLowerCase();
  return (tag.text ?? tag.tag ?? "").toLowerCase();
}

export function normalizeProfile(raw: TikHubProfileResponse): UserProfile {
  const user = raw.data;
  if (!user || user.status === "notfound") throw new Error("No user data in response");

  const hasDefaultAvatar =
    !user.avatar || user.avatar.includes("default_profile");

  return {
    id: user.rest_id,
    name: user.name,
    username: user.profile,
    bio: user.desc || "",
    location: user.location || "",
    url: "",
    avatarUrl: user.avatar?.replace("_normal", "_400x400") ?? "",
    bannerUrl: user.header_image || null,
    followersCount: user.sub_count,
    followingCount: user.friends,
    tweetsCount: user.statuses_count,
    likesCount: 0,
    listedCount: 0,
    createdAt: new Date(user.created_at),
    isVerified: false,
    isBlueVerified: user.blue_verified || false,
    hasDefaultAvatar,
    hasDefaultProfile: false,
  };
}

export function normalizeTweet(raw: TikHubTweet): NormalizedTweet {
  const text = raw.text || "";
  const isRetweet = text.startsWith("RT @");
  const isReply = !isRetweet && raw.conversation_id !== raw.tweet_id;
  const isQuote = !!raw.quoted && !isRetweet;
  const words = extractWords(text);

  const hashtags = (raw.entities?.hashtags ?? []).map(extractHashtagText);
  const urlCount = raw.entities?.urls?.length ?? 0;
  const mentionCount = raw.entities?.user_mentions?.length ?? 0;
  const hasMedia =
    !!raw.media &&
    (
      (raw.media.photo?.length ?? 0) +
      (raw.media.video?.length ?? 0) +
      (raw.media.animated_gif?.length ?? 0)
    ) > 0;

  return {
    id: raw.tweet_id,
    text,
    createdAt: new Date(raw.created_at),
    isRetweet,
    isReply,
    isQuote,
    retweetCount: raw.retweets,
    likeCount: raw.favorites,
    replyCount: raw.replies,
    quoteCount: raw.quotes,
    hashtagCount: hashtags.length,
    urlCount,
    mentionCount,
    hasMedia,
    charCount: text.length,
    wordCount: words.length,
    emojiCount: countEmojis(text),
    lang: raw.lang || "",
    source: extractSourceClient(raw.source || ""),
    hashtags,
    words,
  };
}
