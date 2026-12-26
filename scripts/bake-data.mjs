// Writes the latest commit of each project to src/content/repos.json. A failed request keeps the committed entry.
import { readFileSync, writeFileSync } from "node:fs";
import { projects } from "../src/content/projects.ts";

const file = new URL("../src/content/repos.json", import.meta.url);
const previous = JSON.parse(readFileSync(file, "utf8"));
const token = process.env.GITHUB_TOKEN;

async function latest(slug) {
  const response = await fetch(`https://api.github.com/repos/${slug}/commits?per_page=1`, {
    headers: { accept: "application/vnd.github+json", ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const [{ sha, commit }] = await response.json();
  return { sha: sha.slice(0, 7), date: commit.committer.date.slice(0, 10), subject: commit.message.split("\n")[0] };
}

const entries = await Promise.all(
  projects.map(async ({ slug }) => {
    try {
      return [slug, await latest(slug)];
    } catch (error) {
      console.warn(`${slug}: kept the committed entry (${error.message})`);
      return [slug, previous[slug]];
    }
  }),
);
writeFileSync(file, `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`);
