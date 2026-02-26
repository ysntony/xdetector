// ===== Raw API Response Types (TikHub v2 schema) =====

export interface TikHubProfileData {
  status: string; // "active" | "notfound"
  profile: string; // screen_name
  rest_id: string;
  blue_verified: boolean;
  avatar: string;
  header_image: string | null;
  desc: string;
  name: string;
  protected: boolean;
  location: string;
  friends: number; // following count
  sub_count: number; // followers count
  statuses_count: number;
  created_at: string; // "Thu Jun 13 15:48:13 +0000 2024"
  id: string;
}

export interface TikHubProfileResponse {
  code: number;
  message: string;
  data: TikHubProfileData;
}

export interface TikHubTweet {
  tweet_id: string;
  text: string;
  created_at: string;
  favorites: number;
  retweets: number;
  replies: number;
  quotes: number;
  lang: string;
  source: string; // HTML: <a href="...">Client Name</a>
  conversation_id: string;
  entities?: {
    hashtags: Array<{ text?: string; tag?: string } | string>;
    urls: Array<{ expanded_url?: string } | string>;
    user_mentions: Array<{ screen_name?: string } | string>;
  };
  media?: {
    photo?: unknown[];
    video?: unknown[];
    animated_gif?: unknown[];
  };
  quoted?: unknown;
}

export interface TikHubTimelineResponse {
  code: number;
  message: string;
  data: {
    timeline: TikHubTweet[];
    pinned?: TikHubTweet;
    next_cursor: string | null;
    prev_cursor: string | null;
    status: string;
  };
}

// ===== Normalized Types =====

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  bio: string;
  location: string;
  url: string;
  avatarUrl: string;
  bannerUrl: string | null;
  followersCount: number;
  followingCount: number;
  tweetsCount: number;
  likesCount: number;
  listedCount: number;
  createdAt: Date;
  isVerified: boolean;
  isBlueVerified: boolean;
  hasDefaultAvatar: boolean;
  hasDefaultProfile: boolean;
}

export interface NormalizedTweet {
  id: string;
  text: string;
  createdAt: Date;
  isRetweet: boolean;
  isReply: boolean;
  isQuote: boolean;
  retweetCount: number;
  likeCount: number;
  replyCount: number;
  quoteCount: number;
  hashtagCount: number;
  urlCount: number;
  mentionCount: number;
  hasMedia: boolean;
  charCount: number;
  wordCount: number;
  emojiCount: number;
  lang: string;
  source: string; // client name extracted from HTML
  hashtags: string[];
  words: string[];
}

// ===== Signal Types =====

export interface SignalResult {
  id: string;
  label: string;
  value: number; // raw computed value
  score: number; // 0-100, 100 = most suspicious
  weight: number; // within category
  description: string;
  detail: string; // formatted value string
}

export interface SignalCategory {
  id: string;
  label: string;
  weight: number; // 0-1
  score: number; // 0-100 weighted average within category
  signals: SignalResult[];
}

// ===== Final Analysis Result =====

export type Verdict = "Likely Human" | "Suspicious" | "Likely AI-operated";

export interface AnalysisResult {
  profile: UserProfile;
  sampleTweets: NormalizedTweet[]; // 20 most recent non-RT tweets
  categories: SignalCategory[];
  finalScore: number; // 0-100
  verdict: Verdict;
  verdictColor: "green" | "amber" | "red";
  claudeAnalysis: string;
  analyzedAt: Date;
  tweetCount: number; // total tweets analyzed
}

export interface AnalyzeRequest {
  username: string;
}

export interface AnalyzeError {
  error: string;
}
