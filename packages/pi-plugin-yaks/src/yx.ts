import { execSync, spawn } from "node:child_process";
import type { YakNode } from "./types.js";

export class YxError extends Error {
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

function runYx(cwd: string, args: string[], stdin?: string): Promise<string> {
	return new Promise((resolve, reject) => {
		const proc = spawn("yx", args, {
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

		proc.on("close", (code) => {
			if (code !== 0) {
				reject(
					new YxError(
						`yx ${args.join(" ")} failed: ${stderr.trim() || stdout.trim() || `exit code ${code}`}`,
						args,
						cwd,
						code,
						stderr,
					),
				);
			} else {
				resolve(stdout);
			}
		});

		proc.on("error", (err) => {
			if ((err as NodeJS.ErrnoException).code === "ENOENT") {
				reject(
					new YxError(
						"yx CLI not found. Install it: curl -fsSL https://raw.githubusercontent.com/mattwynne/yaks/main/install.sh | bash",
						args,
						cwd,
						null,
						"",
					),
				);
			} else {
				reject(
					new YxError(`Failed to run yx: ${err.message}`, args, cwd, null, ""),
				);
			}
		});
	});
}

export async function yxList(
	cwd: string,
	filter?: "done" | "not-done",
): Promise<YakNode[]> {
	const args = ["ls", "--format", "json"];
	if (filter) args.push("--only", filter);
	const output = await runYx(cwd, args);
	return JSON.parse(output || "[]") as YakNode[];
}

export async function yxShow(cwd: string, name: string): Promise<YakNode> {
	const output = await runYx(cwd, ["show", name, "--format", "json"]);
	return JSON.parse(output) as YakNode;
}

export async function yxAdd(
	cwd: string,
	name: string,
	under?: string,
): Promise<void> {
	const args = ["add", name];
	if (under) args.push("--under", under);
	await runYx(cwd, args);
}

export async function yxStart(cwd: string, name: string): Promise<void> {
	await runYx(cwd, ["start", name]);
}

export async function yxDone(cwd: string, name: string): Promise<void> {
	await runYx(cwd, ["done", name]);
}

export async function yxSetState(
	cwd: string,
	name: string,
	state: string,
): Promise<void> {
	await runYx(cwd, ["state", name, state]);
}

export async function yxMove(
	cwd: string,
	name: string,
	under?: string,
	toRoot?: boolean,
): Promise<void> {
	const args = ["move", name];
	if (toRoot) args.push("--to-root");
	else if (under) args.push("--under", under);
	await runYx(cwd, args);
}

export async function yxTag(
	cwd: string,
	name: string,
	tag: string,
	action: "add" | "rm",
): Promise<void> {
	await runYx(cwd, ["tag", action, name, tag]);
}

export async function yxContext(
	cwd: string,
	name: string,
	text?: string,
): Promise<string> {
	if (text !== undefined) {
		await runYx(cwd, ["context", name], text);
		return text;
	}
	const output = await runYx(cwd, ["context", "--show", name]);
	return output.trim();
}

export async function yxSync(cwd: string): Promise<void> {
	await runYx(cwd, ["sync"]);
}

export function getGitRemoteName(cwd: string): string {
	try {
		const url = execSync("git remote get-url origin", {
			cwd,
			encoding: "utf-8",
		}).trim();
		// Extract "owner/repo" from https or ssh URL
		const match = url.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/);
		if (match) return match[1];
		return (
			url
				.split("/")
				.pop()
				?.replace(/\.git$/, "") || cwd
		);
	} catch {
		return cwd.split("/").pop() || cwd;
	}
}

export async function isYaksRepo(cwd: string): Promise<boolean> {
	try {
		await runYx(cwd, ["ls"]);
		return true;
	} catch {
		return false;
	}
}
