import { cached } from "../cache";

// ---------------------------------------------------------------- LeetCode
export interface LeetCodeStats {
  easy: number;
  medium: number;
  hard: number;
  total: number;
  tags: Record<string, number>;
}

const LC_QUERY = `query userStats($username: String!) {
  matchedUser(username: $username) {
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    tagProblemCounts {
      advanced { tagSlug problemsSolved }
      intermediate { tagSlug problemsSolved }
      fundamental { tagSlug problemsSolved }
    }
  }
}`;

type LcTag = { tagSlug: string; problemsSolved: number };

/** Unofficial LeetCode GraphQL. Returns null on any failure so callers can degrade gracefully. */
export async function fetchLeetCodeStats(username: string, fresh = false): Promise<LeetCodeStats | null> {
  if (!username) return null;
  const load = async (): Promise<LeetCodeStats | null> => {
    try {
      const res = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" },
        body: JSON.stringify({ query: LC_QUERY, variables: { username } }),
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        data?: {
          matchedUser?: {
            submitStatsGlobal?: { acSubmissionNum?: { difficulty: string; count: number }[] };
            tagProblemCounts?: Record<string, LcTag[]>;
          } | null;
        };
      };
      const u = json.data?.matchedUser;
      if (!u) return null;
      const counts = Object.fromEntries((u.submitStatsGlobal?.acSubmissionNum ?? []).map((x) => [x.difficulty.toLowerCase(), x.count]));
      const tags: Record<string, number> = {};
      for (const group of Object.values(u.tagProblemCounts ?? {})) {
        for (const t of group ?? []) tags[t.tagSlug] = t.problemsSolved;
      }
      return { easy: counts.easy ?? 0, medium: counts.medium ?? 0, hard: counts.hard ?? 0, total: counts.all ?? 0, tags };
    } catch {
      return null;
    }
  };
  if (fresh) return load();
  return cached(`lc:${username.toLowerCase()}`, 60 * 30, load);
}

export const TOPIC_TO_LC_TAGS: Record<string, string[]> = {
  arrays: ["array", "hash-table", "two-pointers", "prefix-sum", "sliding-window"],
  strings: ["string", "sliding-window"],
  "linked-lists": ["linked-list"],
  "stacks-queues": ["stack", "queue", "monotonic-stack"],
  trees: ["tree", "binary-tree", "binary-search-tree"],
  graphs: ["graph", "breadth-first-search", "depth-first-search", "topological-sort"],
  dp: ["dynamic-programming"],
  dbms: ["database"],
  sql: ["database"],
};

export function solvedForTopic(stats: LeetCodeStats, topic: string): number {
  const tags = TOPIC_TO_LC_TAGS[topic];
  if (!tags) return stats.total;
  return Math.max(...tags.map((t) => stats.tags[t] ?? 0), 0);
}

// ---------------------------------------------------------------- GitHub
export interface GithubRepo {
  name: string;
  description: string;
  url: string;
  language: string;
  topics: string[];
  stars: number;
  pushedAt: string;
  createdAt: string;
  fork: boolean;
}

export async function fetchGithubRepos(username: string, fresh = false): Promise<GithubRepo[] | null> {
  if (!username) return null;
  const load = async (): Promise<GithubRepo[] | null> => {
    try {
      const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "PlaceU" };
      if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=100`, {
        headers,
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        name: string;
        description: string | null;
        html_url: string;
        language: string | null;
        topics?: string[];
        stargazers_count: number;
        pushed_at: string;
        created_at: string;
        fork: boolean;
      }[];
      return data.map((r) => ({
        name: r.name,
        description: r.description ?? "",
        url: r.html_url,
        language: r.language ?? "",
        topics: r.topics ?? [],
        stars: r.stargazers_count,
        pushedAt: r.pushed_at,
        createdAt: r.created_at,
        fork: r.fork,
      }));
    } catch {
      return null;
    }
  };
  if (fresh) return load();
  return cached(`gh:${username.toLowerCase()}`, 60 * 30, load);
}

// ---------------------------------------------------------------- YouTube
export interface VideoResult {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
}

function parseISODuration(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/**
 * Real YouTube videos from the Data API, filtered by duration (5–90 min) and
 * view count, cached for a week. Returns [] when no API key is configured.
 */
export async function searchYoutube(query: string, max = 2): Promise<VideoResult[]> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key || !query) return [];
  return (
    (await cached(`yt:${query.toLowerCase()}:${max}`, 60 * 60 * 24 * 7, async () => {
      try {
        const search = new URL("https://www.googleapis.com/youtube/v3/search");
        search.search = new URLSearchParams({
          part: "snippet",
          q: query,
          type: "video",
          maxResults: "10",
          relevanceLanguage: "en",
          safeSearch: "strict",
          videoEmbeddable: "true",
          key,
        }).toString();
        const sres = await fetch(search, { signal: AbortSignal.timeout(8000) });
        if (!sres.ok) return [];
        const sjson = (await sres.json()) as { items?: { id: { videoId: string } }[] };
        const ids = (sjson.items ?? []).map((i) => i.id.videoId).filter(Boolean);
        if (!ids.length) return [];
        const vurl = new URL("https://www.googleapis.com/youtube/v3/videos");
        vurl.search = new URLSearchParams({ part: "snippet,contentDetails,statistics", id: ids.join(","), key }).toString();
        const vres = await fetch(vurl, { signal: AbortSignal.timeout(8000) });
        if (!vres.ok) return [];
        const vjson = (await vres.json()) as {
          items?: {
            id: string;
            snippet: { title: string; channelTitle: string };
            contentDetails: { duration: string };
            statistics: { viewCount?: string };
          }[];
        };
        return (vjson.items ?? [])
          .map((v) => ({
            videoId: v.id,
            title: v.snippet.title,
            channel: v.snippet.channelTitle,
            durationSeconds: parseISODuration(v.contentDetails.duration),
            views: Number(v.statistics.viewCount ?? 0),
          }))
          .filter((v) => v.durationSeconds >= 300 && v.durationSeconds <= 5400 && v.views >= 10000)
          .sort((a, b) => b.views - a.views)
          .slice(0, max)
          .map(({ videoId, title, channel, durationSeconds }) => ({ videoId, title, channel, durationSeconds }));
      } catch {
        return [];
      }
    })) ?? []
  );
}

export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
