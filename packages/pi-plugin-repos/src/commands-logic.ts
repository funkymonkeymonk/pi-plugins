import { resolve } from "node:path";
import { getRepoName, isGitRepo } from "./repo-utils.js";
import type { RegisteredRepo } from "./types.js";

export interface AddRepoResult {
	success: boolean;
	repo?: RegisteredRepo;
	message?: string;
}

export interface RemoveRepoResult {
	success: boolean;
	removed?: string;
	message?: string;
}

/**
 * Resolve the path argument for /repos-add.
 */
export function resolveAddPath(args: string, cwd: string): string {
	return args.trim() || cwd;
}

/**
 * Add a repo/directory to the repo list.
 * Performs async git detection on the resolved path.
 */
export async function addRepoToList(
	path: string,
	repos: RegisteredRepo[],
): Promise<{ repos: RegisteredRepo[]; result: AddRepoResult }> {
	const absolutePath = resolve(path);
	if (repos.some((r) => r.path === absolutePath)) {
		return { repos, result: { success: false, message: "Already in context" } };
	}

	const type = (await isGitRepo(absolutePath)) ? "git" : "directory";
	const repo: RegisteredRepo = {
		path: absolutePath,
		name: getRepoName(absolutePath, type),
		type,
	};
	return { repos: [...repos, repo], result: { success: true, repo } };
}

/**
 * Remove a repo from the repo list by path or name.
 */
export function removeRepoFromList(
	pathOrName: string,
	repos: RegisteredRepo[],
): { repos: RegisteredRepo[]; result: RemoveRepoResult } {
	const normalized = resolve(pathOrName);
	const filtered = repos.filter(
		(r) =>
			r.path !== normalized && r.name !== pathOrName && r.path !== pathOrName,
	);
	if (filtered.length === repos.length) {
		return { repos, result: { success: false, message: "Repo not found" } };
	}
	const removed = repos.find(
		(r) =>
			r.path === normalized || r.name === pathOrName || r.path === pathOrName,
	);
	return {
		repos: filtered,
		result: { success: true, removed: removed?.name ?? pathOrName },
	};
}

/**
 * Build lines for /repos-list output.
 */
export function formatRepoList(repos: RegisteredRepo[]): string[] {
	if (repos.length === 0) return ["No active repos. Use /repos or /repos-add"];
	return repos.map(
		(r) => `${r.type === "git" ? "🐙" : "📁"} ${r.name} — ${r.path}`,
	);
}

/**
 * Filter repos for command argument completions.
 */
export function getRepoCompletions(
	prefix: string,
	repos: RegisteredRepo[],
): { value: string; label: string; description: string }[] {
	return repos
		.filter(
			(r) =>
				r.name.startsWith(prefix) ||
				r.path.startsWith(prefix) ||
				(r.alias?.startsWith(prefix) ?? false),
		)
		.map((r) => ({ value: r.path, label: r.name, description: r.path }));
}

/**
 * Parse the /repos-remove argument. Returns undefined when no argument was
 * provided (interactive mode should be used).
 */
export function parseRemoveArg(args: string): string | undefined {
	return args.trim() || undefined;
}

/**
 * Parse a user-provided path and ensure it is absolute.
 */
export function normalizeRepoPath(path: string): string {
	return resolve(path);
}

/**
 * Get the display name for a repo in notifications.
 */
export function repoDisplayName(repo: RegisteredRepo): string {
	return `${repo.name} (${repo.path})`;
}
