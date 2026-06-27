import { execSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import type { BrowserItem } from "./types.js";

/**
 * Check if a path is a git repository
 */
export async function isGitRepo(path: string): Promise<boolean> {
	try {
		execSync("git rev-parse --git-dir", {
			cwd: path,
			stdio: ["pipe", "pipe", "pipe"],
		});
		return true;
	} catch {
		return false;
	}
}

/**
 * Get the git remote name for a repo
 */
export function getGitRemoteName(path: string): string | null {
	try {
		const remote = execSync("git remote get-url origin 2>/dev/null", {
			cwd: path,
			encoding: "utf-8",
			stdio: ["pipe", "pipe", "pipe"],
		}).trim();
		if (remote) {
			// Strip protocol and extension
			const name = remote
				.replace(/^.+:\/\//, "")
				.replace(/\.git$/, "")
				.split("/")
				.pop();
			return name || basename(path);
		}
	} catch {
		// Not a git repo or no remote
	}
	return basename(path);
}

/**
 * Read directory entries and classify them
 */
export async function readDirectory(
	dirPath: string,
	registeredPaths: string[],
): Promise<BrowserItem[]> {
	try {
		const entries = await readdir(dirPath, { withFileTypes: true });
		const items: BrowserItem[] = [];

		for (const entry of entries) {
			// Skip hidden files/dirs except .git
			if (entry.name.startsWith(".") && entry.name !== ".git") continue;

			const fullPath = resolve(dirPath, entry.name);
			const isDir = entry.isDirectory();

			let itemType: "file" | "directory" | "git" = "file";

			let isGit = false;
			if (isDir) {
				isGit = await isGitRepo(fullPath);
				itemType = isGit ? "git" : "directory";
			}

			const isRegistered = registeredPaths.includes(fullPath);

			items.push({
				path: fullPath,
				name: `${isRegistered ? "★ " : ""}${entry.name}${isGit ? " (git)" : ""}`,
				type: itemType,
				isGit,
				depth: 0,
			});
		}

		// Sort: directories first, then git repos, then files
		const sortPriority: Record<string, number> = {
			directory: 0,
			git: 1,
			file: 2,
		};
		items.sort((a, b) => {
			const pa = sortPriority[a.type] ?? 3;
			const pb = sortPriority[b.type] ?? 3;
			if (pa !== pb) return pa - pb;
			return a.name.localeCompare(b.name);
		});

		return items;
	} catch {
		return [];
	}
}

/**
 * Resolve a repo name from path
 */
export function getRepoName(path: string, type: "git" | "directory"): string {
	if (type === "git") {
		const remoteName = getGitRemoteName(path);
		if (remoteName && remoteName !== basename(path)) {
			return remoteName;
		}
	}
	return basename(path);
}

/**
 * Read first lines of a file for preview
 */
export async function readFilePreview(
	path: string,
	maxLines = 50,
): Promise<string> {
	try {
		const content = await readFile(path, "utf-8");
		const lines = content.split("\n");
		return lines.slice(0, maxLines).join("\n");
	} catch {
		return "";
	}
}
