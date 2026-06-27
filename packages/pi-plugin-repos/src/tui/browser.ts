import type { Theme } from "@earendil-works/pi-coding-agent";
import type { TUI } from "@earendil-works/pi-tui";
import { Key, matchesKey } from "@earendil-works/pi-tui";
import { readDirectory } from "../repo-utils.js";
import type { BrowserItem, RegisteredRepo } from "../types.js";
import { renderBrowser } from "./browser-render.js";

type BrowserMode = "browser" | "filter";

export interface BrowserState {
	currentPath: string;
	items: BrowserItem[];
	selectedIndex: number;
	scrollOffset: number;
	filterText: string;
	mode: BrowserMode;
	message: string;
	messageType: "info" | "success" | "warning" | "error";
}

export interface BrowserCallbacks {
	onAdd: (path: string, type: "git" | "directory") => void;
	onRemove: (path: string) => void;
	onClose: () => void;
	onNavigate: (path: string) => void;
}

export class RepoBrowserComponent {
	private state: BrowserState;
	private registeredPaths: string[];
	private callbacks: BrowserCallbacks;
	private theme: Theme;
	private tui: TUI;
	private maxVisibleLines: number;
	private cachedWidth?: number;
	private cachedLines?: string[];
	private version = 0;
	private cachedVersion = -1;

	constructor(
		startPath: string,
		registeredRepos: RegisteredRepo[],
		theme: Theme,
		tui: TUI,
		callbacks: BrowserCallbacks,
		maxVisibleLines = 20,
	) {
		this.theme = theme;
		this.tui = tui;
		this.registeredPaths = registeredRepos.map((r) => r.path);
		this.callbacks = callbacks;
		this.maxVisibleLines = maxVisibleLines;
		this.state = {
			currentPath: startPath,
			items: [],
			selectedIndex: 0,
			scrollOffset: 0,
			filterText: "",
			mode: "browser",
			message: "",
			messageType: "info",
		};
		void this.refreshItems();
	}

	private get filteredItems(): BrowserItem[] {
		if (!this.state.filterText) return this.state.items;
		const query = this.state.filterText.toLowerCase();
		return this.state.items.filter((item) =>
			item.name.toLowerCase().includes(query),
		);
	}

	private async refreshItems(): Promise<void> {
		this.state.items = await readDirectory(
			this.state.currentPath,
			this.registeredPaths,
		);
		this.state.selectedIndex = Math.min(
			this.state.selectedIndex,
			Math.max(0, this.filteredItems.length - 1),
		);
		this.clampScroll();
		this.invalidate();
		this.tui.requestRender();
	}

	private clampScroll(): void {
		const visibleCount = this.filteredItems.length;
		if (visibleCount <= this.maxVisibleLines) {
			this.state.scrollOffset = 0;
		} else {
			this.state.scrollOffset = Math.min(
				Math.max(
					0,
					this.state.selectedIndex - Math.floor(this.maxVisibleLines / 2),
				),
				visibleCount - this.maxVisibleLines,
			);
			this.state.scrollOffset = Math.max(0, this.state.scrollOffset);
		}
	}

	private setMode(mode: BrowserMode): void {
		this.state.mode = mode;
		this.invalidate();
		this.tui.requestRender();
	}

	private navigateInto(item: BrowserItem): void {
		if (item.type === "file") return;
		this.state.currentPath = item.path;
		this.state.selectedIndex = 0;
		this.state.scrollOffset = 0;
		this.state.filterText = "";
		this.callbacks.onNavigate(item.path);
		void this.refreshItems();
	}

	private navigateUp(): void {
		const parts = this.state.currentPath.split("/").filter(Boolean);
		const parent = parts.length <= 1 ? "/" : `/${parts.slice(0, -1).join("/")}`;
		this.state.currentPath = parent;
		this.state.selectedIndex = 0;
		this.state.scrollOffset = 0;
		this.state.filterText = "";
		this.callbacks.onNavigate(parent);
		void this.refreshItems();
	}

	private addSelected(): void {
		const item = this.filteredItems[this.state.selectedIndex];
		if (!item) return;
		if (item.type === "file") {
			this.showMessage("Only directories/repos can be added", "warning");
			return;
		}
		this.callbacks.onAdd(item.path, item.type === "git" ? "git" : "directory");
	}

	private removeSelected(): void {
		const item = this.filteredItems[this.state.selectedIndex];
		if (!item) return;
		if (!this.registeredPaths.includes(item.path)) {
			this.showMessage("Not in active context", "warning");
			return;
		}
		this.callbacks.onRemove(item.path);
	}

	private showMessage(
		message: string,
		type: "info" | "success" | "warning" | "error" = "info",
	): void {
		this.state.message = message;
		this.state.messageType = type;
		this.invalidate();
		this.tui.requestRender();
		setTimeout(() => {
			if (this.state.message === message) {
				this.state.message = "";
				this.invalidate();
				this.tui.requestRender();
			}
		}, 3000);
	}

	private handleFilterInput(data: string): void {
		if (matchesKey(data, Key.escape) || matchesKey(data, "ctrl+c")) {
			this.state.filterText = "";
			this.setMode("browser");
			return;
		}

		if (matchesKey(data, Key.enter)) {
			this.setMode("browser");
			return;
		}

		if (matchesKey(data, Key.backspace) || data === "\x7f") {
			if (this.state.filterText.length > 0) {
				this.state.filterText = this.state.filterText.slice(0, -1);
				this.state.selectedIndex = 0;
				this.state.scrollOffset = 0;
				this.invalidate();
				this.tui.requestRender();
			}
			return;
		}

		if (matchesKey(data, Key.ctrl("u"))) {
			this.state.filterText = "";
			this.state.selectedIndex = 0;
			this.state.scrollOffset = 0;
			this.invalidate();
			this.tui.requestRender();
			return;
		}

		if (data.length === 1 && data.charCodeAt(0) >= 32) {
			this.state.filterText += data;
			this.state.selectedIndex = 0;
			this.state.scrollOffset = 0;
			this.invalidate();
			this.tui.requestRender();
		}
	}

	updateRegisteredPaths(paths: string[]): void {
		this.registeredPaths = paths;
		void this.refreshItems();
	}

	handleInput(data: string): void {
		if (this.state.mode === "filter") {
			this.handleFilterInput(data);
			return;
		}

		if (matchesKey(data, Key.escape) || matchesKey(data, "ctrl+c")) {
			this.callbacks.onClose();
			return;
		}

		if (matchesKey(data, Key.up)) {
			if (this.state.selectedIndex > 0) {
				this.state.selectedIndex--;
				this.clampScroll();
				this.version++;
				this.tui.requestRender();
			}
			return;
		}

		if (matchesKey(data, Key.down)) {
			const visibleCount = this.filteredItems.length;
			if (this.state.selectedIndex < visibleCount - 1) {
				this.state.selectedIndex++;
				this.clampScroll();
				this.version++;
				this.tui.requestRender();
			}
			return;
		}

		if (matchesKey(data, Key.home)) {
			this.state.selectedIndex = 0;
			this.clampScroll();
			this.version++;
			this.tui.requestRender();
			return;
		}

		if (matchesKey(data, Key.end)) {
			this.state.selectedIndex = Math.max(0, this.filteredItems.length - 1);
			this.clampScroll();
			this.version++;
			this.tui.requestRender();
			return;
		}

		if (matchesKey(data, Key.enter) || matchesKey(data, Key.right)) {
			const item = this.filteredItems[this.state.selectedIndex];
			if (item) this.navigateInto(item);
			return;
		}

		if (matchesKey(data, Key.backspace) || matchesKey(data, Key.left)) {
			this.navigateUp();
			return;
		}

		if (data === "/") {
			this.setMode("filter");
			return;
		}

		if (data === " " || data === "a" || data === "A") {
			this.addSelected();
			return;
		}

		if (data === "r" || data === "R") {
			this.removeSelected();
			return;
		}

		if (data === "~") {
			const home = process.env.HOME;
			if (home) {
				this.state.currentPath = home;
				this.state.selectedIndex = 0;
				this.state.filterText = "";
				void this.refreshItems();
			}
			return;
		}

		if (data === "h" || data === "H") {
			this.state.currentPath = "/";
			this.state.selectedIndex = 0;
			this.state.filterText = "";
			void this.refreshItems();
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

		const lines = renderBrowser(
			{
				currentPath: this.state.currentPath,
				items: this.filteredItems,
				selectedIndex: this.state.selectedIndex,
				scrollOffset: this.state.scrollOffset,
				filterText: this.state.filterText,
				mode: this.state.mode,
				message: this.state.message,
				messageType: this.state.messageType,
				activeCount: this.registeredPaths.length,
			},
			width,
			this.maxVisibleLines,
			this.theme,
		);

		this.cachedLines = lines;
		this.cachedWidth = width;
		this.cachedVersion = this.version;
		return lines;
	}
}
