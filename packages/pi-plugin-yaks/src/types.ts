/**
 * Yak node as returned by `yx ls --format json` and `yx show <name> --format json`
 */
export interface YakNode {
	id: string;
	name: string;
	state: "todo" | "wip" | "blocked" | "done";
	context?: string;
	parent_id?: string | null;
	tags?: string[];
	fields?: Record<string, unknown>;
	children?: YakNode[];
}

/**
 * A repository that has been registered with the plugin
 */
export interface YakRepo {
	path: string;
	name: string; // Derived from remote or directory name
}

/**
 * Persisted plugin state stored via pi.appendEntry
 */
export interface YaksPluginState {
	repos: YakRepo[];
}

/**
 * Flattened display line for TUI rendering
 */
export interface FlatYakLine {
	repo?: string;
	node: YakNode;
	depth: number;
	isLast: boolean;
	ancestorPrefixes: boolean[];
}
