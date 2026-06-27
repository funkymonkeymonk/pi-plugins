/**
 * Diátaxis quadrant types
 */
export type DiataxisType = "tutorial" | "howto" | "reference" | "explanation";

/**
 * A discovered documentation file
 */
export interface DocFile {
	path: string;
	relativePath: string;
	name: string;
	content: string;
	wordCount: number;
	headingCount: number;
	codeBlockCount: number;
}

/**
 * Classification result for a doc file
 */
export interface DocClassification {
	file: DocFile;
	quadrant: DiataxisType | "unknown";
	isLandingPage: boolean;
	confidence: number; // 0-1
	reason: string;
	issues: DocIssue[];
}

/**
 * An issue found in a doc file
 */
export interface DocIssue {
	severity: "error" | "warning" | "info";
	message: string;
	category: "structure" | "content" | "completeness" | "style";
}

/**
 * Review report for a documentation set
 */
export interface DocReviewReport {
	docsDir: string;
	totalFiles: number;
	totalWords: number;
	classifications: DocClassification[];
	quadrantCounts: Record<DiataxisType | "unknown", number>;
	gaps: DocGap[];
	issues: DocIssue[];
	score: number; // 0-100
}

/**
 * A gap in documentation coverage
 */
export interface DocGap {
	quadrant: DiataxisType;
	message: string;
	priority: "high" | "medium" | "low";
}

/**
 * A file change detected in a PR/branch
 */
export interface FileChange {
	path: string;
	status: "added" | "modified" | "deleted";
	oldContent?: string;
	newContent?: string;
}

/**
 * Proposed doc update based on code changes
 */
export interface DocUpdateProposal {
	change: FileChange;
	targetDoc: string;
	action: "update" | "create" | "delete";
	reason: string;
	proposedContent?: string;
}

/**
 * Reorganization plan
 */
export interface ReorganizationPlan {
	currentStructure: string[];
	proposedStructure: DirEntry[];
	moves: FileMove[];
	newFiles: NewFile[];
}

export interface DirEntry {
	path: string;
	type: "dir" | "file";
	quadrant?: DiataxisType;
}

export interface FileMove {
	from: string;
	to: string;
	reason: string;
}

export interface NewFile {
	path: string;
	quadrant: DiataxisType;
	description: string;
}

/**
 * Diátaxis quadrant metadata
 */
export const QUADRANT_INFO: Record<
	DiataxisType,
	{ label: string; color: string; description: string }
> = {
	tutorial: {
		label: "Tutorials",
		color: "success",
		description: "Learning-oriented lessons",
	},
	howto: {
		label: "How-to Guides",
		color: "accent",
		description: "Problem-oriented recipes",
	},
	reference: {
		label: "Reference",
		color: "muted",
		description: "Information-oriented descriptions",
	},
	explanation: {
		label: "Explanation",
		color: "warning",
		description: "Understanding-oriented discussion",
	},
};
