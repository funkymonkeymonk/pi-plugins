import type { Theme, ThemeColor } from "@earendil-works/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";
import type { BrowserItem } from "../types.js";

export interface BrowserViewModel {
	currentPath: string;
	items: BrowserItem[];
	selectedIndex: number;
	scrollOffset: number;
	filterText: string;
	mode: "browser" | "filter";
	message: string;
	messageType: "info" | "success" | "warning" | "error";
	activeCount: number;
}

export function renderBrowser(
	vm: BrowserViewModel,
	width: number,
	maxVisibleLines: number,
	theme: Theme,
): string[] {
	const th = theme;
	const lines: string[] = [];

	// Title bar
	const title = th.fg("accent", th.bold(" Repo Browser "));
	const titleLine =
		th.fg("borderMuted", "─".repeat(2)) +
		title +
		th.fg(
			"borderMuted",
			"─".repeat(Math.max(0, width - visibleWidth(title) - 4)),
		);
	lines.push(truncateToWidth(titleLine, width));

	// Current path
	lines.push(
		truncateToWidth(
			`  ${th.fg("muted", "Path:")} ${th.fg("text", vm.currentPath)}`,
			width,
		),
	);

	// Active repos count
	lines.push(
		truncateToWidth(
			`  ${th.fg("muted", "Active repos:")} ${th.fg("accent", vm.activeCount.toString())}`,
			width,
		),
	);

	// Filter input or separator
	if (vm.mode === "filter") {
		const filterDisplay = vm.filterText || th.fg("dim", "type to filter...");
		lines.push(truncateToWidth(`  /${filterDisplay}`, width));
	} else {
		lines.push(th.fg("borderMuted", "─".repeat(width)));
	}

	// Directory listing
	if (vm.items.length === 0) {
		lines.push(truncateToWidth(`  ${th.fg("dim", "No items")}`, width));
		for (let i = 1; i < maxVisibleLines; i++) {
			lines.push("");
		}
	} else {
		const start = vm.scrollOffset;
		const end = Math.min(start + maxVisibleLines, vm.items.length);
		for (let i = start; i < end; i++) {
			const item = vm.items[i];
			const isSelected = i === vm.selectedIndex;
			lines.push(renderItemLine(item, isSelected, theme, width));
		}
		const renderedCount = Math.max(0, end - start);
		for (let i = renderedCount; i < maxVisibleLines; i++) {
			lines.push("");
		}
	}

	// Bottom separator
	lines.push(th.fg("borderMuted", "─".repeat(width)));

	// Message
	if (vm.message) {
		const colorMap: Record<string, ThemeColor> = {
			info: "accent",
			success: "success",
			warning: "warning",
			error: "error",
		};
		lines.push(
			truncateToWidth(
				`  ${th.fg(colorMap[vm.messageType] ?? "text", vm.message)}`,
				width,
			),
		);
	}

	// Help
	const help = th.fg(
		"dim",
		"↑↓ navigate • enter/right into • backspace/left up • / filter • space/a add • r remove • esc close",
	);
	lines.push(truncateToWidth(help, width));

	return lines;
}

export function renderItemLine(
	item: BrowserItem,
	isSelected: boolean,
	theme: Theme,
	width: number,
): string {
	const th = theme;
	const prefix = isSelected ? th.fg("accent", "> ") : "  ";
	const icon =
		item.type === "git" ? "🐙" : item.type === "directory" ? "📁" : "📄";
	const color =
		item.type === "git"
			? "success"
			: item.type === "directory"
				? "accent"
				: "text";
	const cleanName = item.name.replace(/^★ /, "");
	const marker = item.name.startsWith("★ ") ? th.fg("success", "★ ") : "  ";
	const name = th.fg(color, cleanName);
	const line = `${prefix}${marker}${icon} ${name}`;
	return truncateToWidth(line, width);
}
