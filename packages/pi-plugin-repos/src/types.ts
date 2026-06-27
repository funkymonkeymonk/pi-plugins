/**
 * A registered repository/directory
 */
export interface RegisteredRepo {
	path: string;
	name: string; // Derived from remote or directory name
	type: "git" | "directory";
	alias?: string; // User-friendly label
}

/**
 * Persisted plugin state stored via pi.appendEntry
 */
export interface ReposPluginState {
	repos: RegisteredRepo[];
	searchRoots: string[];
}

/**
 * An item in the file browser
 */
export interface BrowserItem {
	path: string;
	name: string;
	type: "file" | "directory" | "git";
	isGit?: boolean;
	depth: number;
	alias?: string;
}

/**
 * Search root configuration
 */
export interface SearchRoot {
	path: string;
	label: string;
}
