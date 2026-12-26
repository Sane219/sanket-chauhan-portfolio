import repos from "./repos.json";

export interface LatestCommit {
  /** Short sha. */
  sha: string;
  /** yyyy-mm-dd */
  date: string;
  subject: string;
}

const bySlug: Partial<Record<string, LatestCommit>> = repos;

/** Latest commit on the default branch when the site was built. `slug` is `Project.slug`. */
export const latestCommit = (slug: string) => bySlug[slug];
