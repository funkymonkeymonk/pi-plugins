import { execFile } from "node:child_process";
import type { OpItem, OpItemDetail, OpVault } from "./types.js";

function execFilePromise(
	file: string,
	args: string[],
	options?: { timeout?: number; env?: NodeJS.ProcessEnv },
): Promise<{ stdout: string; stderr: string }> {
	return new Promise((resolve, reject) => {
		execFile(file, args, options ?? {}, (err, stdout, stderr) => {
			if (err) {
				reject(err);
			} else {
				resolve({ stdout, stderr });
			}
		});
	});
}

/**
 * Check whether 1Password CLI is currently authenticated.
 * Uses a short timeout so it fails fast when a popup is needed.
 */
export async function isOpAuthenticated(timeoutMs = 3000): Promise<boolean> {
	try {
		await execFilePromise("op", ["account", "get", "--format=json"], {
			timeout: timeoutMs,
			env: process.env,
		});
		return true;
	} catch {
		return false;
	}
}

/**
 * Trigger an op signin. Idempotent when already authenticated.
 */
export async function opSignin(): Promise<string> {
	const { stdout } = await execFilePromise("op", ["signin"], {
		env: process.env,
	});
	return stdout.trim();
}

/**
 * List vaults in the authenticated account.
 */
export async function opVaultList(): Promise<OpVault[]> {
	const { stdout } = await execFilePromise(
		"op",
		["vault", "list", "--format=json"],
		{ env: process.env },
	);
	return JSON.parse(stdout) as OpVault[];
}

/**
 * List items in a vault.
 */
export async function opItemList(vault: string): Promise<OpItem[]> {
	const { stdout } = await execFilePromise(
		"op",
		["item", "list", "--vault", vault, "--format=json"],
		{ env: process.env },
	);
	return JSON.parse(stdout) as OpItem[];
}

/**
 * Get details for an item in a vault.
 */
export async function opItemGet(
	vault: string,
	item: string,
): Promise<OpItemDetail> {
	const { stdout } = await execFilePromise(
		"op",
		["item", "get", item, "--vault", vault, "--format=json"],
		{ env: process.env },
	);
	return JSON.parse(stdout) as OpItemDetail;
}

/**
 * Read the value of a secret reference.
 */
export async function opRead(reference: string): Promise<string> {
	const { stdout } = await execFilePromise("op", ["read", reference], {
		env: process.env,
	});
	return stdout.trim();
}
