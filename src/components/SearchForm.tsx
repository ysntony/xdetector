"use client";

import { useState, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";

interface SearchFormProps {
  onSubmit: (username: string) => void;
  loading: boolean;
}

export function SearchForm({ onSubmit, loading }: SearchFormProps) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = value.replace(/^@/, "").trim();
    if (clean) onSubmit(clean);
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 w-full max-w-lg">
      <div className="relative flex-1">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
          @
        </span>
        <Input
          className="pl-7 bg-background/50 border-border/60 focus:border-primary/50"
          placeholder="username"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={loading}
          autoComplete="off"
          spellCheck={false}
          maxLength={15}
        />
      </div>
      <Button type="submit" disabled={loading || !value.trim()}>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <Search className="h-4 w-4 mr-2" />
        )}
        {loading ? "Analyzing…" : "Analyze"}
      </Button>
    </form>
  );
}
