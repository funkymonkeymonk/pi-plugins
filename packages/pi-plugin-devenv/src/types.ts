/**
 * Represents a discovered devenv project
 */
export interface DevenvProject {
	path: string;
	name: string;
}

/**
 * Persisted plugin state stored via pi.appendEntry
 */
export interface DevenvPluginState {
	projects: DevenvProject[];
}

/**
 * A devenv task as listed by `devenv tasks list`
 */
export interface DevenvTask {
	name: string;
	description?: string;
	command?: string;
	status?: string;
}

/**
 * A devenv process as listed by `devenv processes list`
 */
export interface DevenvProcess {
	name: string;
	status: "running" | "stopped" | "waiting" | "error" | string;
	pid?: number;
}

/**
 * Unified result returned by every devenv helper.
 *
 * All helpers write stdout+stderr to a temp file so callers — including
 * agents that called an upstream tool — can inspect full I/O on demand,
 * regardless of exit code.  The path lives in the tool `.details` payload
 * and is safe to read with the built-in `read` tool.
 */
export interface DevenvResult {
	/** Non-zero when the process exited with an error */
	exitCode: number;
	stdout: string;
	stderr: string;
	/** Path to a temp log file containing the combined output of the command. */
	outputFilePath: string;
}
