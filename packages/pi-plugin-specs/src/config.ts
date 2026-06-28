import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { SpecsConfig } from "./types.js";

export const DEFAULT_SPEC_DIR = "specs";

export const DEFAULT_ALLOWED_PATTERNS = [
	// Spec Kit & general AI-SDD patterns
	"specs/**",
	".specs/**",
	"**/*spec.md",
	"**/spec.md",
	"**/plan.md",
	"**/tasks.md",
	"**/constitution.md",
	"**/research.md",
	"**/data-model.md",
	"**/quickstart.md",
	"**/contracts/**",
	// OpenSpec patterns
	"openspec/**",
	"**/proposal.md",
	"**/design.md",
	"**/config.yaml",
	"**/config.yml",
	// Kiro patterns
	"**/requirements.md",
	"**/design.md",
	"**/tasks.md",
	// Tessl / generic spec-driven
	"**/*-spec.md",
	"**/*-design.md",
	"**/*-tasks.md",
	"**/*-requirements.md",
	"**/*-proposal.md",
	"**/*-plan.md",
];

export const DEFAULT_BLOCKED_PATTERNS: string[] = [];

export const DEFAULT_TEMPLATES = [
	"spec-kit",
	"spec-kit-plan",
	"spec-kit-tasks",
	"openspec",
	"openspec-proposal",
	"openspec-design",
	"openspec-tasks",
	"kiro",
	"kiro-design",
	"kiro-tasks",
	"constitution",
];

export const DEFAULT_CONFIG: SpecsConfig = {
	specDir: DEFAULT_SPEC_DIR,
	allowedPatterns: DEFAULT_ALLOWED_PATTERNS,
	blockedPatterns: DEFAULT_BLOCKED_PATTERNS,
	templates: DEFAULT_TEMPLATES,
};

function loadSettingsFile(path: string): unknown {
	if (!existsSync(path)) return {};
	try {
		const text = readFileSync(path, "utf-8");
		return JSON.parse(text);
	} catch {
		return {};
	}
}

function getAgentDir(): string {
	return join(
		process.env.HOME || process.env.USERPROFILE || ".",
		".pi",
		"agent",
	);
}

export function resolveSpecConfig(cwd: string, agentDir?: string): SpecsConfig {
	const globalSettingsPath = join(agentDir ?? getAgentDir(), "settings.json");
	const projectSettingsPath = join(cwd, ".pi", "settings.json");

	const globalSettings = loadSettingsFile(globalSettingsPath);
	const projectSettings = loadSettingsFile(projectSettingsPath);

	const globalSpecs =
		typeof globalSettings === "object" &&
		globalSettings !== null &&
		"specs" in globalSettings
			? (globalSettings as Record<string, unknown>).specs
			: {};

	const projectSpecs =
		typeof projectSettings === "object" &&
		projectSettings !== null &&
		"specs" in projectSettings
			? (projectSettings as Record<string, unknown>).specs
			: {};

	return mergeConfig(
		mergeConfig(DEFAULT_CONFIG, parseSpecsConfig(globalSpecs)),
		parseSpecsConfig(projectSpecs),
	);
}

export function parseSpecsConfig(raw: unknown): Partial<SpecsConfig> {
	if (typeof raw !== "object" || raw === null) return {};
	const obj = raw as Record<string, unknown>;
	const result: Partial<SpecsConfig> = {};

	if (typeof obj.specDir === "string") result.specDir = obj.specDir;
	if (Array.isArray(obj.allowedPatterns))
		result.allowedPatterns = obj.allowedPatterns.filter(
			(s): s is string => typeof s === "string",
		);
	if (Array.isArray(obj.blockedPatterns))
		result.blockedPatterns = obj.blockedPatterns.filter(
			(s): s is string => typeof s === "string",
		);
	if (Array.isArray(obj.templates))
		result.templates = obj.templates.filter(
			(s): s is string => typeof s === "string",
		);

	return result;
}

export function mergeConfig(
	base: SpecsConfig,
	override: Partial<SpecsConfig>,
): SpecsConfig {
	return {
		specDir: override.specDir ?? base.specDir,
		allowedPatterns: override.allowedPatterns ?? base.allowedPatterns,
		blockedPatterns: override.blockedPatterns ?? base.blockedPatterns,
		templates: override.templates ?? base.templates,
	};
}
