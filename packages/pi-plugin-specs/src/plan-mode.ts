import type { SpecsConfig } from "./types.js";

/**
 * Check if a path matches a glob-like pattern.
 * Supports * and ** wildcards.
 */
export function matchPattern(path: string, pattern: string): boolean {
	// Normalize path separators
	const normalizedPath = path.replace(/\\/g, "/");

	// Convert glob to regex
	let regexStr = "^";
	let i = 0;
	while (i < pattern.length) {
		const c = pattern[i];
		if (c === "*") {
			if (pattern[i + 1] === "*") {
				// **/ matches any number of path segments including trailing slash
				if (pattern[i + 2] === "/") {
					regexStr += "(?:.*/)?";
					i += 3;
				} else {
					// ** matches any number of path segments
					regexStr += ".*";
					i += 2;
				}
			} else {
				// * matches anything except /
				regexStr += "[^/]*";
				i++;
			}
		} else if (c === "?") {
			regexStr += ".";
			i++;
		} else if (/[.+^${}()|[\]\\\\]/.test(c)) {
			regexStr += `\\${c}`;
			i++;
		} else {
			regexStr += c;
			i++;
		}
	}
	regexStr += "$";

	try {
		const regex = new RegExp(regexStr, "i");
		return regex.test(normalizedPath);
	} catch {
		return normalizedPath.includes(pattern.replace(/\*/g, ""));
	}
}

/**
 * Determine if a given file path is a spec file according to config.
 */
export function isSpecFile(filePath: string, config: SpecsConfig): boolean {
	const normalizedPath = filePath.replace(/\\/g, "/");

	// First check blocked patterns
	for (const pattern of config.blockedPatterns) {
		if (matchPattern(normalizedPath, pattern)) {
			return false;
		}
	}

	// Check if path is inside the spec directory
	const specDirPrefix = config.specDir.replace(/\\/g, "/");
	const inSpecDir =
		normalizedPath === specDirPrefix ||
		normalizedPath.startsWith(`${specDirPrefix}/`);

	if (inSpecDir) {
		return true;
	}

	// Check allowed patterns
	for (const pattern of config.allowedPatterns) {
		if (matchPattern(normalizedPath, pattern)) {
			return true;
		}
	}

	return false;
}

/**
 * Validate whether a write/edit operation is permitted in plan mode.
 */
export function canWriteInPlanMode(
	filePath: string,
	config: SpecsConfig,
): { allowed: boolean; reason?: string } {
	if (isSpecFile(filePath, config)) {
		return { allowed: true };
	}
	return {
		allowed: false,
		reason: `Plan mode active: only spec files are writable. "${filePath}" does not match allowed spec patterns. Use /spec-mode to exit planning mode or write to ${config.specDir}/.`,
	};
}
