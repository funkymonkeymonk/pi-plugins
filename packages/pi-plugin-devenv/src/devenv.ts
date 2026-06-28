import { spawn } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export class DevenvError extends Error {
	constructor(
		message: string,
		public readonly command: string[],
		public readonly cwd: string,
		public readonly exitCode: number | null,
		public readonly stderr: string,
	) {
		super(message);
	}
}

/**
 * Generic result for any devenv CLI invocation.
 * Every command writes stdout+stderr to a temp file so callers
 * (and agents) can inspect full I/O on demand — regardless of exit code.
 */
export interface DevenvResult {
	exitCode: number;
	stdout: string;
	stderr: string;
	/** Path to a temp file containing the combined output for on-demand inspection. */
	outputFilePath: string;
}

/* ---- internal helper --------------------------------------------------- */

async function runDevenv(
	cwd: string,
	args: string[],
	stdin?: string,
): Promise<DevenvResult> {
	const tempDir = await mkdtemp(path.join(os.tmpdir(), "devenv-"));
	const filePath = path.join(tempDir, "output.log");

	return new Promise((resolve, reject) => {
		const proc = spawn("devenv", args, {
			cwd,
			env: { ...process.env, NO_COLOR: "1" },
		});

		let stdout = "";
		let stderr = "";

		proc.stdout.on("data", (data) => {
			stdout += data.toString();
		});

		proc.stderr.on("data", (data) => {
			stderr += data.toString();
		});

		if (stdin !== undefined) {
			proc.stdin.write(stdin);
			proc.stdin.end();
		}

		proc.on("close", async (code) => {
			try {
				await writeFile(
					filePath,
					`Exit code: ${code}\n\n--- stdout ---\n${stdout}\n--- stderr ---\n${stderr}`,
					{ mode: 0o644 },
				);
				resolve({
					exitCode: code ?? -1,
					stdout,
					stderr,
					outputFilePath: filePath,
				});
			} catch {
				reject(
					new Error(`Failed to write output log for devenv ${args.join(" ")}`),
				);
			}
		});

		proc.on("error", async (err) => {
			if ((err as NodeJS.ErrnoException).code === "ENOENT") {
				reject(
					new DevenvError(
						"devenv CLI not found. Install it: https://devenv.sh/getting-started/",
						args,
						cwd,
						null,
						"",
					),
				);
			} else {
				reject(
					new DevenvError(
						`Failed to run devenv: ${err.message}`,
						args,
						cwd,
						null,
						"",
					),
				);
			}
		});
	});
}

/* ---- exported helpers -------------------------------------------------- *
 * All helpers return DevenvResult (exitCode + output file path).            *
 * Tool wrappers decide whether the specific operation is "terminal" on       *
 * non-zero exit and shape the tool result accordingly.                      */

export async function devenvInfo(cwd: string): Promise<DevenvResult> {
	return runDevenv(cwd, ["info"]);
}

export async function devenvTasksList(cwd: string): Promise<DevenvResult> {
	return runDevenv(cwd, ["tasks", "list"]);
}

export async function devenvTasksRun(
	cwd: string,
	taskName: string,
): Promise<DevenvResult> {
	return runDevenv(cwd, ["tasks", "run", taskName]);
}

export async function devenvTest(cwd: string): Promise<DevenvResult> {
	return runDevenv(cwd, ["test"]);
}

export async function devenvBuild(
	cwd: string,
	attribute?: string,
): Promise<DevenvResult> {
	const args = ["build"];
	if (attribute) args.push(attribute);
	return runDevenv(cwd, args);
}

export async function devenvUp(
	cwd: string,
	detached = false,
): Promise<DevenvResult> {
	const args = ["up"];
	if (detached) args.push("-d");
	return runDevenv(cwd, args);
}

export async function devenvDown(cwd: string): Promise<DevenvResult> {
	return runDevenv(cwd, ["down"]);
}

export async function devenvProcessesList(cwd: string): Promise<DevenvResult> {
	return runDevenv(cwd, ["processes", "list"]);
}

export async function devenvProcessesStart(
	cwd: string,
	name?: string,
): Promise<DevenvResult> {
	const args = ["processes", "start"];
	if (name) args.push(name);
	return runDevenv(cwd, args);
}

export async function devenvProcessesStop(
	cwd: string,
	name?: string,
): Promise<DevenvResult> {
	const args = ["processes", "stop"];
	if (name) args.push(name);
	return runDevenv(cwd, args);
}

export async function devenvProcessesRestart(
	cwd: string,
	name: string,
): Promise<DevenvResult> {
	return runDevenv(cwd, ["processes", "restart", name]);
}

export async function devenvProcessesLogs(
	cwd: string,
	name: string,
): Promise<DevenvResult> {
	return runDevenv(cwd, ["processes", "logs", name]);
}

export async function devenvProcessesStatus(
	cwd: string,
	name: string,
): Promise<DevenvResult> {
	return runDevenv(cwd, ["processes", "status", name]);
}

export async function devenvUpdate(cwd: string): Promise<DevenvResult> {
	return runDevenv(cwd, ["update"]);
}

export async function devenvGc(cwd: string): Promise<DevenvResult> {
	return runDevenv(cwd, ["gc"]);
}

/** Convenience wrapper for callers that only care about success/failure. */
export async function isDevenvProject(cwd: string): Promise<boolean> {
	try {
		const result = await runDevenv(cwd, ["info"]);
		return result.exitCode === 0;
	} catch {
		return false;
	}
}
