import { ApiError, ok, withAuth } from "@/lib/api";
import { githubProjects } from "@/lib/services/resume";
import { loadUser } from "@/lib/services/task-actions";

export const GET = withAuth(
  async (_req, { userId }) => {
    const user = await loadUser(userId);
    const username = user.links?.githubUsername;
    if (!username) throw new ApiError(400, "no_github", "Add your GitHub username in Settings first.");
    const projects = await githubProjects(username);
    if (!projects) throw new ApiError(502, "github_unavailable", "Couldn't load repos from GitHub. Check the username in Settings, or GitHub's hourly rate limit may have been reached. Try again later.");
    return ok(projects);
  },
  { rateLimit: { key: "github", limit: 20, windowSec: 3600 } },
);
