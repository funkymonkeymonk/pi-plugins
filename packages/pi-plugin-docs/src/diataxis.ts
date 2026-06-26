/**
 * Deep Diátaxis framework knowledge.
 *
 * Diátaxis identifies four distinct needs and four corresponding forms:
 * - Tutorials: learning-oriented, practical, teacher-pupil relationship
 * - How-to guides: problem-oriented, practical, user at work
 * - Reference: information-oriented, theoretical, neutral description
 * - Explanation: understanding-oriented, theoretical, discursive
 *
 * Two dimensions:
 * - Action vs Cognition (doing vs knowing)
 * - Acquisition vs Application (study vs work)
 *
 * Quality:
 * - Functional: accuracy, completeness, consistency (Diátaxis can't give this)
 * - Deep: flow, fitting needs, beauty, anticipation (Diátaxis helps create this)
 */

export type DiataxisQuadrant =
	| "tutorial"
	| "howto"
	| "reference"
	| "explanation";

export const QUADRANT_INFO: Record<
	DiataxisQuadrant,
	{
		label: string;
		color: "accent" | "muted" | "success" | "warning";
		description: string;
		purpose: string;
		form: string;
		analogy: string;
		answers: string;
		orientedTo: string;
		keyPrinciples: string[];
		language: string[];
		whatItIsNot: string[];
		qualityCriteria: string[];
	}
> = {
	tutorial: {
		label: "Tutorials",
		color: "success",
		description: "Learning-oriented lessons",
		purpose: "Provide a learning experience",
		form: "A lesson",
		analogy: "Teaching a child to cook",
		answers: "Can you teach me to…?",
		orientedTo: "Learning (acquisition of skill)",
		keyPrinciples: [
			"Don't try to teach - provide an experience through which the learner learns",
			"Show the learner where they'll be going",
			"Deliver visible results early and often",
			"Maintain a narrative of the expected",
			"Point out what the learner should notice",
			"Target the feeling of doing",
			"Encourage and permit repetition",
			"Ruthlessly minimise explanation",
			"Focus on the concrete and particular",
			"Ignore options and alternatives",
			"Aspire to perfect reliability",
		],
		language: [
			"We will… (first-person plural, tutor and learner together)",
			"First, do x. Now, do y. Now that you have done y, do z.",
			"The output should look something like…",
			"Notice that… Remember that… Let's check…",
			"You have built a… (describe and admire what was accomplished)",
			"We must always do x before y because… (minimal explanation, link to full explanation)",
		],
		whatItIsNot: [
			"NOT a how-to guide (serves work, not study)",
			"NOT reference (does not describe machinery)",
			"NOT explanation (does not discuss background)",
			"NOT a place for extended explanation or theory",
			"NOT a list of all possible options",
		],
		qualityCriteria: [
			"The learner achieves a meaningful, successful, logical, usefully complete experience",
			"The learner can repeat steps for the pleasure of success",
			"Every step produces a comprehensible result",
			"The tutorial works for every user, every time",
			"The learner gains confidence and the feeling of doing",
		],
	},
	howto: {
		label: "How-to Guides",
		color: "accent",
		description: "Problem-oriented recipes",
		purpose: "Help achieve a particular goal",
		form: "A series of steps",
		analogy: "A recipe in a cookbook",
		answers: "How do I…?",
		orientedTo: "Goals (application of skill)",
		keyPrinciples: [
			"Address real-world goals from the user's perspective, not the machinery's",
			"Assume the user is already competent",
			"Address real-world complexity - be adaptable",
			"Omit the unnecessary - practical usability over completeness",
			"Provide a set of instructions (actions, including thinking and judgement)",
			"Describe a logical sequence with sense and meaning",
			"Seek flow - smooth progress that anticipates the user",
			"Pay attention to naming - titles must say exactly what the guide shows",
		],
		language: [
			"This guide shows you how to…",
			"If you want x, do y. To achieve w, do z.",
			"Refer to the x reference guide for a full list of options.",
			"In the case of…, an alternative approach is to…",
		],
		whatItIsNot: [
			"NOT a tutorial (does not teach, assumes competence)",
			"NOT reference (does not describe all options)",
			"NOT explanation (does not discuss why)",
			"NOT merely procedural - may fork, branch, require judgement",
			"NOT defined by tool operations but by user needs",
		],
		qualityCriteria: [
			"Addresses a real human project/need",
			"The user can adapt guidance to their situation",
			"Has flow - smooth progress that anticipates needs",
			"Title clearly states the problem it solves",
			"Does not pollute with completeness or explanation",
		],
	},
	reference: {
		label: "Reference",
		color: "muted",
		description: "Information-oriented descriptions",
		purpose: "Describe the machinery",
		form: "Dry description",
		analogy: "Information on the back of a food packet",
		answers: "What is…?",
		orientedTo: "Information (application of skill)",
		keyPrinciples: [
			"Describe and only describe - neutral, austere",
			"Adopt standard patterns - consistency is key",
			"Respect the structure of the machinery",
			"Provide examples as illustration, not instruction",
			"Be wholly authoritative - no doubt or ambiguity",
			"One hardly reads reference; one consults it",
		],
		language: [
			"State facts about the machinery and its behaviour",
			"List commands, options, operations, features, flags, limitations, error messages",
			"You must use a. You must not apply b unless c. Never d.",
			"Sub-commands are: a, b, c, d, e, f.",
		],
		whatItIsNot: [
			"NOT a how-to guide (does not instruct)",
			"NOT explanation (does not discuss or opine)",
			"NOT a tutorial (does not lead through learning)",
			"NOT a place for discussion, interpretation, or opinion",
			"NOT marketing or persuasive writing",
		],
		qualityCriteria: [
			"Accurate, complete, reliable, free of distraction",
			"Structure mirrors the structure of the product",
			"Standard patterns throughout",
			"Examples illustrate without instructing",
			"Neutral as a map or chart",
		],
	},
	explanation: {
		label: "Explanation",
		color: "warning",
		description: "Understanding-oriented discussion",
		purpose: "Illuminate a topic",
		form: "Discursive explanation",
		analogy: "An article on culinary social history",
		answers: "Why…?",
		orientedTo: "Understanding (acquisition of skill)",
		keyPrinciples: [
			"Make connections to other things",
			"Provide context and background",
			"Talk ABOUT the subject - circle around it from different angles",
			"Admit opinion and perspective",
			"Consider alternatives, counter-examples, multiple approaches",
			"Keep closely bounded - don't absorb instruction or description",
			"Serve reflection - the user is away from the work",
		],
		language: [
			"The reason for x is because historically, y…",
			"W is better than z, because…",
			"An x in system y is analogous to a w in system z. However…",
			"Some users prefer w (because z). This can be a good approach, but…",
			"An x interacts with a y as follows:…",
		],
		whatItIsNot: [
			"NOT reference (is not neutral description)",
			"NOT a tutorial (does not guide through doing)",
			"NOT a how-to guide (does not solve a problem)",
			"NOT a place for extended technical description",
			"NOT instruction or procedure",
		],
		qualityCriteria: [
			"Deepens and broadens understanding",
			"Brings clarity, light, and context",
			"Permits reflection - can be read away from the product",
			"Makes connections between concepts",
			"Bounded - does not creep into other quadrants",
		],
	},
};

/**
 * The Diátaxis compass - a decision tool.
 * Ask: action or cognition? acquisition or application?
 */
export function compass(
	contentType: "action" | "cognition",
	serveType: "acquisition" | "application",
): DiataxisQuadrant {
	if (contentType === "action" && serveType === "acquisition")
		return "tutorial";
	if (contentType === "action" && serveType === "application") return "howto";
	if (contentType === "cognition" && serveType === "application")
		return "reference";
	return "explanation";
}

/**
 * Common anti-patterns that violate Diátaxis principles.
 */
export const ANTI_PATTERNS = [
	{
		name: "Tutorial-Howto Conflation",
		description: "Mixing learning-oriented and problem-oriented content",
		quadrants: ["tutorial", "howto"],
		fix: "Separate: the lesson belongs in tutorial, the task solution belongs in how-to",
	},
	{
		name: "Reference Creep",
		description: "Explanation or instruction leaking into reference material",
		quadrants: ["reference"],
		fix: "Move discussion to explanation, move instruction to how-to guides",
	},
	{
		name: "Tutorial Overload",
		description: "Too much explanation in a tutorial",
		quadrants: ["tutorial"],
		fix: "Move explanation to explanation docs, link from tutorial",
	},
	{
		name: "How-to Guide Completeness",
		description: "Trying to cover all options in a how-to guide",
		quadrants: ["howto"],
		fix: "Link to reference for completeness, keep how-to focused on the task",
	},
	{
		name: "Missing Quadrant",
		description: "One or more quadrants completely absent",
		quadrants: ["tutorial", "howto", "reference", "explanation"],
		fix: "Create landing pages and initial content for missing quadrants",
	},
	{
		name: "Explanation as Reference",
		description: "Trying to make explanation neutral and descriptive",
		quadrants: ["explanation"],
		fix: "Allow opinion, perspective, and discussion in explanation",
	},
];

/**
 * Quality checklist for each quadrant.
 */
export function getQualityChecklist(quadrant: DiataxisQuadrant): string[] {
	const info = QUADRANT_INFO[quadrant];
	return [
		`□ Serves the need: ${info.orientedTo}`,
		`□ Form is appropriate: ${info.form}`,
		`□ Purpose is clear: ${info.purpose}`,
		...info.keyPrinciples.slice(0, 5).map((p) => `□ ${p}`),
		...info.qualityCriteria.map((c) => `□ ${c}`),
	];
}
