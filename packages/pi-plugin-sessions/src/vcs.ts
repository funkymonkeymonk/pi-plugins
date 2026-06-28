import { execFileSync } from "node:child_process";
import type { VcsForkResult, VcsSnapshot, VcsType } from "./types.js";

export class VcsError extends Error {
	constructor(
		message: string,
		public readonly command: string,
		public readonly cwd: string,
	) {
		super(message);
	}
}

function runCommand(cwd: string, command: string, args: string[]): string {
	try {
		return execFileSync(command, args, {
			cwd,
			encoding: "utf-8",
			stdio: ["pipe", "pipe", "pipe"],
			timeout: 10000,
		}).trim();
	} catch (err: unknown) {
		const stderr =
			err && typeof err === "object" && "stderr" in err
				? String((err as Record<string, unknown>).stderr)
				: "";
		const message = err instanceof Error ? err.message : String(err);
		throw new VcsError(
			`${command} ${args.join(" ")} failed: ${stderr || message}`,
			`${command} ${args.join(" ")}`,
			cwd,
		);
	}
}

function runCommandSilent(
	cwd: string,
	command: string,
	args: string[],
): string | null {
	try {
		return execFileSync(command, args, {
			cwd,
			encoding: "utf-8",
			stdio: ["pipe", "pipe", "pipe"],
			timeout: 5000,
		}).trim();
	} catch {
		return null;
	}
}

/**
 * Detect which VCS is active in the given directory.
 * JJ takes precedence since it often operates over git repos.
 */
export function detectVcs(cwd: string): VcsType {
	if (runCommandSilent(cwd, "jj", ["root"])) return "jj";
	if (runCommandSilent(cwd, "git", ["rev-parse", "--show-toplevel"]))
		return "git";
	return "none";
}

/**
 * Capture a snapshot of the current VCS state
 */
export function captureSnapshot(cwd: string): VcsSnapshot {
	const vcs = detectVcs(cwd);
	const timestamp = Date.now();

	switch (vcs) {
		case "jj":
			return captureJjSnapshot(cwd, timestamp);
		case "git":
			return captureGitSnapshot(cwd, timestamp);
		default:
			return { type: "none", cwd, revision: "", timestamp };
	}
}

function captureJjSnapshot(cwd: string, timestamp: number): VcsSnapshot {
	// Get change id and description
	const logOutput = runCommand(cwd, "jj", [
		"log",
		"--revisions",
		"@",
		"--no-graph",
		"--template",
		'change_id.shortest() ++ "\n" ++ description.first_line()',
	]);
	const [changeId, ...descParts] = logOutput.split("\n");
	const description = descParts.join("\n") || undefined;

	// Get bookmarks pointing at @
	const bookmarkOutput = runCommandSilent(cwd, "jj", [
		"bookmark",
		"list",
		"--template",
		'name ++ "\n"',
	]);
	const bookmarks = bookmarkOutput
		? bookmarkOutput
				.split("\n")
				.map((b) => b.trim())
				.filter((b) => b.length > 0)
		: undefined;

	return {
		type: "jj",
		cwd,
		revision: changeId || "unknown",
		description,
		bookmarks: bookmarks && bookmarks.length > 0 ? bookmarks : undefined,
		timestamp,
	};
}

function captureGitSnapshot(cwd: string, timestamp: number): VcsSnapshot {
	const hash = runCommand(cwd, "git", ["rev-parse", "HEAD"]);
	const description =
		runCommandSilent(cwd, "git", ["log", "-1", "--format=%s"]) || undefined;
	const branch = runCommandSilent(cwd, "git", ["branch", "--show-current"]);
	const bookmarks = branch ? [branch] : undefined;

	return {
		type: "git",
		cwd,
		revision: hash,
		description,
		bookmarks,
		timestamp,
	};
}

/**
 * Create a fork (jj workspace/bookmark or git branch) from a given revision
 */
export async function createFork(
	cwd: string,
	fromRevision: string,
	name: string,
	type?: "workspace" | "bookmark" | "branch",
): Promise<VcsForkResult> {
	const vcs = detectVcs(cwd);

	if (vcs === "jj") {
		return createJjFork(cwd, fromRevision, name, type);
	}

	if (vcs === "git") {
		return createGitFork(cwd, fromRevision, name, type);
	}

	return { type: "none", name, fromRevision };
}

async function createJjFork(
	cwd: string,
	fromRevision: string,
	name: string,
	type?: "workspace" | "bookmark" | "branch",
): Promise<VcsForkResult> {
	// Default to bookmark if not specified (jj's lightweight branches)
	const forkType = type || "bookmark";

	if (forkType === "workspace") {
		// Create a new jj workspace
		const workspacePath = `${cwd}/.jj/workspaces/${name}`;
		runCommand(cwd, "jj", ["workspace", "add", workspacePath]);
		return {
			type: "jj-workspace",
			name,
			fromRevision,
		};
	}

	// For bookmark/branch: create bookmark at revision, then optionally switch
	runCommand(cwd, "jj", [
		"bookmark",
		"create",
		name,
		"--revision",
		fromRevision,
	]);

	// Switch to the new bookmark
	try {
		runCommand(cwd, "jj", ["new", name]);
	} catch {
		// If new fails, just describe the current change to note the fork
		runCommand(cwd, "jj", [
			"describe",
			"--message",
			`Forked from ${fromRevision} as bookmark ${name}`,
		]);
	}

	// Get the new change id
	const newChange = runCommandSilent(cwd, "jj", [
		"log",
		"--revisions",
		"@",
		"--no-graph",
		"--template",
		"change_id.shortest()",
	]);

	return {
		type: "jj-bookmark",
		name,
		fromRevision,
		newRevision: newChange || undefined,
	};
}

async function createGitFork(
	cwd: string,
	fromRevision: string,
	name: string,
	type?: "workspace" | "bookmark" | "branch",
): Promise<VcsForkResult> {
	const forkType = type || "branch";

	if (forkType === "workspace") {
		const worktreePath = `${cwd}/../${name}`;
		runCommand(cwd, "git", [
			"worktree",
			"add",
			"-b",
			name,
			worktreePath,
			fromRevision,
		]);
		return {
			type: "git-branch",
			name,
			fromRevision,
		};
	}

	runCommand(cwd, "git", ["branch", name, fromRevision]);
	return {
		type: "git-branch",
		name,
		fromRevision,
	};
}

/**
 * Restore working directory to a specific revision
 */
export function restoreRevision(cwd: string, revision: string): void {
	const vcs = detectVcs(cwd);

	if (vcs === "jj") {
		// jj new creates a new change on top, use jj edit to just move working copy
		try {
			runCommand(cwd, "jj", ["edit", revision]);
		} catch {
			// Fallback: create new change on top
			runCommand(cwd, "jj", ["new", revision]);
		}
	} else if (vcs === "git") {
		runCommand(cwd, "git", ["checkout", revision]);
	}
}

/**
 * Format a snapshot for display
 */
export function formatSnapshot(snapshot: VcsSnapshot): string {
	const { type, revision, description, bookmarks } = snapshot;
	const bm = bookmarks?.length ? ` (${bookmarks.join(", ")})` : "";
	const desc = description ? `: ${description}` : "";
	return `${type}: ${revision}${bm}${desc}`;
}

/**
 * Check if a VCS is available at all
 */
export function hasVcs(cwd: string): boolean {
	return detectVcs(cwd) !== "none";
}
