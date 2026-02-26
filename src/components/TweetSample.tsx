import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import type { NormalizedTweet } from "@/lib/types";

interface TweetSampleProps {
  tweets: NormalizedTweet[];
}

export function TweetSample({ tweets }: TweetSampleProps) {
  if (tweets.length === 0) return null;

  return (
    <div className="space-y-2">
      {tweets.map((tweet) => (
        <Card key={tweet.id} className="bg-card/30 border-border/40">
          <CardContent className="p-3">
            <p className="text-sm leading-relaxed break-words">{tweet.text}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(tweet.createdAt, { addSuffix: true })}
              </span>
              {tweet.source && (
                <span className="text-xs text-muted-foreground">· {tweet.source}</span>
              )}
              {tweet.isReply && (
                <Badge variant="outline" className="text-xs px-1.5 py-0">reply</Badge>
              )}
              {tweet.isQuote && (
                <Badge variant="outline" className="text-xs px-1.5 py-0">quote</Badge>
              )}
              {tweet.hasMedia && (
                <Badge variant="outline" className="text-xs px-1.5 py-0">media</Badge>
              )}
              {tweet.hashtagCount > 3 && (
                <Badge
                  variant="secondary"
                  className="text-xs px-1.5 py-0 text-amber-400 bg-amber-400/10 border-amber-400/20"
                >
                  {tweet.hashtagCount} hashtags
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
