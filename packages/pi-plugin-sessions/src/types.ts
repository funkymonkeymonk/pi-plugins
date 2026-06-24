/**
 * The type of version control system detected
 */
export type VcsType = "git" | "jj" | "none";

/**
 * A snapshot of VCS state at a point in time
 */
export interface VcsSnapshot {
	/** VCS backend: git, jj, or none */
	type: VcsType;
	/** Working directory where the snapshot was taken */
	cwd: string;
	/** Revision identifier (git commit hash or jj change id) */
	revision: string;
	/** Human-readable description of the revision */
	description?: string;
	/** Branch/bookmark names pointing at this revision */
	bookmarks?: string[];
	/** Timestamp when the snapshot was taken */
	timestamp: number;
}

/**
 * A checkpoint linking a Pi session entry to a VCS snapshot
 */
export interface SessionCheckpoint {
	/** The Pi session entry ID this checkpoint corresponds to */
	entryId: string;
	/** The VCS snapshot */
	snapshot: VcsSnapshot;
	/** Optional human-readable label (e.g., "before-refactor") */
	label?: string;
}

/**
 * Persisted plugin state stored via pi.appendEntry
 */
export interface SessionsPluginState {
	checkpoints: SessionCheckpoint[];
}

/**
 * A VCS fork operation result
 */
export interface VcsForkResult {
	/** Type of fork created */
	type: "jj-workspace" | "jj-bookmark" | "git-branch" | "none";
	/** Name of the created workspace/bookmark/branch */
	name: string;
	/** The revision that was forked from */
	fromRevision: string;
	/** The new revision (for jj) or branch ref (for git) */
	newRevision?: string;
}
