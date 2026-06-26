import type { Theme } from "@earendil-works/pi-coding-agent";
import type { TUI } from "@earendil-works/pi-tui";
import {
	Key,
	matchesKey,
	truncateToWidth,
	visibleWidth,
} from "@earendil-works/pi-tui";
import type { YakNode, YakRepo } from "../types.js";

type FlatLine =
	| {
			type: "repo";
			repo: YakRepo;
			depth: number;
			isLast: boolean;
			ancestorPrefixes: boolean[];
	  }
	| {
			type: "yak";
			repo: YakRepo;
			yak: YakNode;
			depth: number;
			isLast: boolean;
			ancestorPrefixes: boolean[];
	  };

function flattenRepo(
	repo: YakRepo,
	yaks: YakNode[],
	ancestorPrefixes: boolean[] = [],
): FlatLine[] {
	const lines: FlatLine[] = [];
	lines.push({
		type: "repo",
		repo,
		depth: 0,
		isLast: false,
		ancestorPrefixes: [],
	});

	function walk(nodes: YakNode[], depth: number, prefixes: boolean[]): void {
		for (let i = 0; i < nodes.length; i++) {
			const node = nodes[i];
			const isLast = i === nodes.length - 1;
			lines.push({
				type: "yak",
				repo,
				yak: node,
				depth,
				isLast,
				ancestorPrefixes: [...prefixes],
			});
			if (node.children && node.children.length > 0) {
				walk(node.children, depth + 1, [...prefixes, !isLast]);
			}
		}
	}

	walk(yaks, 0, ancestorPrefixes);
	return lines;
}

function stateSymbol(state: string): string {
	switch (state) {
		case "wip":
			return "●";
		case "blocked":
			return "⏸";
		case "done":
			return "✓";
		default:
			return "○";
	}
}

function stateColor(theme: Theme, state: string): (s: string) => string {
	switch (state) {
		case "wip":
			return (s) => theme.fg("success", s);
		case "blocked":
			return (s) => theme.fg("warning", s);
		case "done":
			return (s) => theme.fg("dim", s);
		default:
			return (s) => theme.fg("muted", s);
	}
}

export class YaksTreeComponent {
	private repos: YakRepo[];
	private repoYaks: Map<string, YakNode[]>;
	private flatLines: FlatLine[] = [];
	private cursor = 0;
	private scrollOffset = 0;
	private maxVisibleLines = 18;
	private theme: Theme;
	private tui: TUI;
	private onClose: () => void;
	private onAction?: (action: string, repo: string, yakName: string) => void;
	private cachedWidth?: number;
	private cachedLines?: string[];
	private version = 0;
	private cachedVersion = -1;

	constructor(
		repos: YakRepo[],
		repoYaks: Map<string, YakNode[]>,
		theme: Theme,
		tui: TUI,
		onClose: () => void,
		onAction?: (action: string, repo: string, yakName: string) => void,
	) {
		this.repos = repos;
		this.repoYaks = repoYaks;
		this.theme = theme;
		this.tui = tui;
		this.onClose = onClose;
		this.onAction = onAction;
		this.rebuildLines();
	}

	private rebuildLines(): void {
		this.flatLines = [];
		for (const repo of this.repos) {
			const yaks = this.repoYaks.get(repo.path) || [];
			this.flatLines.push(...flattenRepo(repo, yaks));
		}
		this.cursor = Math.min(this.cursor, Math.max(0, this.flatLines.length - 1));
		this.clampScroll();
	}

	private clampScroll(): void {
		if (this.flatLines.length <= this.maxVisibleLines) {
			this.scrollOffset = 0;
		} else {
			this.scrollOffset = Math.min(
				Math.max(0, this.cursor - Math.floor(this.maxVisibleLines / 2)),
				this.flatLines.length - this.maxVisibleLines,
			);
			this.scrollOffset = Math.max(0, this.scrollOffset);
		}
	}

	handleInput(data: string): void {
		if (matchesKey(data, Key.escape) || matchesKey(data, "ctrl+c")) {
			this.onClose();
			return;
		}

		if (matchesKey(data, Key.up)) {
			if (this.cursor > 0) {
				this.cursor--;
				this.clampScroll();
				this.version++;
				this.tui.requestRender();
			}
			return;
		}

		if (matchesKey(data, Key.down)) {
			if (this.cursor < this.flatLines.length - 1) {
				this.cursor++;
				this.clampScroll();
				this.version++;
				this.tui.requestRender();
			}
			return;
		}

		if (matchesKey(data, Key.home)) {
			this.cursor = 0;
			this.clampScroll();
			this.version++;
			this.tui.requestRender();
			return;
		}

		if (matchesKey(data, Key.end)) {
			this.cursor = this.flatLines.length - 1;
			this.clampScroll();
			this.version++;
			this.tui.requestRender();
			return;
		}

		if (matchesKey(data, Key.enter) || matchesKey(data, "return")) {
			const line = this.flatLines[this.cursor];
			if (line?.type === "yak" && this.onAction) {
				this.onAction("select", line.repo.path, line.yak?.name);
			}
			return;
		}

		// Quick actions
		if (data === "s" || data === "S") {
			const line = this.flatLines[this.cursor];
			if (line?.type === "yak" && this.onAction) {
				this.onAction("start", line.repo.path, line.yak?.name);
			}
			return;
		}
		if (data === "d" || data === "D") {
			const line = this.flatLines[this.cursor];
			if (line?.type === "yak" && this.onAction) {
				this.onAction("done", line.repo.path, line.yak?.name);
			}
			return;
		}
		if (data === "r" || data === "R") {
			this.onAction?.("refresh", "", "");
			return;
		}
	}

	invalidate(): void {
		this.cachedWidth = undefined;
		this.cachedLines = undefined;
	}

	render(width: number): string[] {
		if (
			this.cachedWidth === width &&
			this.cachedVersion === this.version &&
			this.cachedLines
		) {
			return this.cachedLines;
		}

		const th = this.theme;
		const lines: string[] = [];

		// Title
		const title = th.fg("accent", th.bold(" Yaks "));
		const titleLine =
			th.fg("borderMuted", "─".repeat(3)) +
			title +
			th.fg("borderMuted", "─".repeat(Math.max(0, width - 10)));
		lines.push(truncateToWidth(titleLine, width));

		if (this.flatLines.length === 0) {
			lines.push("");
			lines.push(truncateToWidth(`  ${th.fg("dim", "No yaks found.")}`, width));
			lines.push(
				truncateToWidth(
					`  ${th.fg("dim", "Run yak_add to create one.")}`,
					width,
				),
			);
		} else {
			const visibleLines = this.flatLines.slice(
				this.scrollOffset,
				this.scrollOffset + this.maxVisibleLines,
			);

			for (let i = 0; i < visibleLines.length; i++) {
				const line = visibleLines[i];
				const absoluteIndex = this.scrollOffset + i;
				const isSelected = absoluteIndex === this.cursor;
				lines.push(
					truncateToWidth(this.renderLine(line, width - 2, isSelected), width),
				);
			}

			// Pad to maxVisibleLines if needed
			for (let i = visibleLines.length; i < this.maxVisibleLines; i++) {
				lines.push("");
			}
		}

		// Status / detail bar
		lines.push(th.fg("borderMuted", "─".repeat(width)));
		const detailLine = this.renderDetail(width);
		lines.push(truncateToWidth(detailLine, width));

		// Help
		const help = th.fg(
			"dim",
			"↑↓ navigate • enter select • s start • d done • r refresh • esc close",
		);
		lines.push(truncateToWidth(help, width));

		this.cachedLines = lines;
		this.cachedWidth = width;
		this.cachedVersion = this.version;
		return lines;
	}

	private renderLine(
		line: FlatLine,
		width: number,
		isSelected: boolean,
	): string {
		const th = this.theme;
		const selPrefix = isSelected ? th.fg("accent", "> ") : "  ";

		if (line.type === "repo") {
			const text = `📁 ${th.fg("accent", th.bold(line.repo.name))}`;
			return `${selPrefix}${text}`;
		}

		if (!line.yak) return `${selPrefix}${th.fg("dim", "?")}`;
		const yak = line.yak;
		const prefix = this.buildTreePrefix(line);
		const sym = stateSymbol(yak.state);
		const colorFn = stateColor(th, yak.state);
		const name =
			yak.state === "done" ? th.fg("dim", yak.name) : th.fg("text", yak.name);
		const tags = yak.tags?.length ? th.fg("dim", ` ${yak.tags.join(" ")}`) : "";
		const text = `${prefix}${colorFn(sym)} ${name}${tags}`;
		return `${selPrefix}${text}`;
	}

	private buildTreePrefix(line: FlatLine): string {
		if (line.type === "repo") return "";
		const parts: string[] = [];
		for (const cont of line.ancestorPrefixes) {
			parts.push(cont ? "│  " : "   ");
		}
		if (line.depth > 0) {
			parts.push(line.isLast ? "└─ " : "├─ ");
		}
		return parts.join("");
	}

	private renderDetail(width: number): string {
		const th = this.theme;
		const line = this.flatLines[this.cursor];
		if (!line) return `  ${th.fg("dim", "No selection")}`;

		if (line.type === "repo") {
			return `  ${th.fg("accent", line.repo.name)} ${th.fg("dim", line.repo.path)}`;
		}

		if (!line.yak) return `  ${th.fg("dim", "?")}`;
		const yak = line.yak;
		const state = th.fg(
			yak.state === "done"
				? "dim"
				: yak.state === "wip"
					? "success"
					: yak.state === "blocked"
						? "warning"
						: "muted",
			yak.state,
		);
		let text = `  ${th.fg("accent", yak.name)} [${state}]`;
		if (yak.tags?.length) {
			text += ` ${th.fg("dim", yak.tags.join(" "))}`;
		}
		if (yak.context) {
			const ctxPreview = yak.context
				.replace(/\n/g, " ")
				.slice(0, Math.max(0, width - visibleWidth(text) - 4));
			if (ctxPreview) text += ` ${th.fg("dim", `| ${ctxPreview}`)}`;
		}
		return text;
	}

	updateRepos(repos: YakRepo[], repoYaks: Map<string, YakNode[]>): void {
		this.repos = repos;
		this.repoYaks = repoYaks;
		this.rebuildLines();
		this.version++;
	}
}
