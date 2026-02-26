import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, MapPin, Link2, Users } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { UserProfile } from "@/lib/types";

interface ProfileCardProps {
  profile: UserProfile;
  tweetCount: number;
}

export function ProfileCard({ profile, tweetCount }: ProfileCardProps) {
  return (
    <Card className="bg-card/50 border-border/50 backdrop-blur">
      <CardContent className="p-5">
        <div className="flex gap-4 items-start">
          <Avatar className="h-16 w-16 shrink-0 ring-2 ring-border/40">
            <AvatarImage src={profile.avatarUrl} alt={profile.name} />
            <AvatarFallback className="text-lg font-semibold">
              {profile.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-lg leading-tight truncate">{profile.name}</h2>
              {profile.isBlueVerified && (
                <Badge variant="secondary" className="text-blue-400 bg-blue-400/10 border-blue-400/20 text-xs">
                  ✓ Verified
                </Badge>
              )}
              {profile.hasDefaultAvatar && (
                <Badge variant="destructive" className="text-xs">Default avatar</Badge>
              )}
            </div>
            <p className="text-muted-foreground text-sm">@{profile.username}</p>

            {profile.bio && (
              <p className="mt-2 text-sm leading-relaxed line-clamp-2">{profile.bio}</p>
            )}

            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
              {profile.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {profile.location}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Joined {formatDistanceToNow(profile.createdAt, { addSuffix: true })}
              </span>
              {profile.url && (
                <span className="flex items-center gap-1">
                  <Link2 className="h-3 w-3" />
                  <span className="truncate max-w-[150px]">{profile.url}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-border/30">
          <Stat label="Tweets" value={profile.tweetsCount} />
          <Stat label="Analyzed" value={tweetCount} />
          <Stat label="Followers" value={profile.followersCount} />
          <Stat label="Following" value={profile.followingCount} />
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <p className="font-semibold text-sm">{formatNumber(value)}</p>
      <p className="text-muted-foreground text-xs">{label}</p>
    </div>
  );
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}
