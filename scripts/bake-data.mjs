// Writes the latest commit of each project to src/content/repos.json, and when the commits were made to log.json.
// A failed request keeps the committed entry.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { projects } from "../src/content/projects.ts";

const file = new URL("../src/content/repos.json", import.meta.url);
const previous = JSON.parse(readFileSync(file, "utf8"));
const logFile = new URL("../src/content/log.json", import.meta.url);
const previousLog = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : {};
const token = process.env.GITHUB_TOKEN;

/** Hours are counted in India, where the commits were made. GitHub returns UTC. */
const hourInIndia = (iso) => new Date(Date.parse(iso) + 5.5 * 3_600_000).getUTCHours();

async function history(slug) {
  const response = await fetch(`https://api.github.com/repos/${slug}/commits?per_page=100`, {
    headers: { accept: "application/vnd.github+json", ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const commits = await response.json();
  const [{ sha, commit }] = commits;
  const hours = Array(24).fill(0);
  for (const c of commits) hours[hourInIndia(c.commit.author.date)]++;
  return {
    latest: { sha: sha.slice(0, 7), date: commit.committer.date.slice(0, 10), subject: commit.message.split("\n")[0] },
    hours,
  };
}

const entries = await Promise.all(
  projects.map(async ({ slug }) => {
    try {
      return [slug, await history(slug)];
    } catch (error) {
      console.warn(`${slug}: kept the committed entry (${error.message})`);
      return [slug, { latest: previous[slug], hours: previousLog[slug] }];
    }
  }),
);
const pick = (key) => `${JSON.stringify(Object.fromEntries(entries.map(([slug, e]) => [slug, e[key]])), null, 2)}\n`;
writeFileSync(file, pick("latest"));
writeFileSync(logFile, pick("hours"));
