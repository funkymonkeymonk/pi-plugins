import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as opModule from "./op.js";
import { registerTools } from "./tools.js";
import type { InjectedSecret } from "./types.js";

function createMockPi(): ExtensionAPI {
	const tools: Array<{
		name: string;
		execute?: (...args: unknown[]) => Promise<unknown>;
	}> = [];
	return {
		registerTool: vi.fn((t) => tools.push(t)),
	} as unknown as ExtensionAPI;
}

type ToolResult = {
	content: Array<{ text: string }>;
	details: Record<string, unknown> & {
		item?: { fields: Array<Record<string, unknown>> };
	};
};

function getTool(mockPi: ExtensionAPI, name: string) {
	const tool = (
		mockPi.registerTool as ReturnType<typeof vi.fn>
	).mock.calls.find((call) => call[0].name === name);
	return tool?.[0] as
		| (Record<string, unknown> & {
				execute?: (...args: unknown[]) => Promise<unknown>;
		  })
		| undefined;
}

describe("registerTools", () => {
	let secrets: InjectedSecret[];
	let mockPi: ExtensionAPI;

	beforeEach(() => {
		vi.restoreAllMocks();
		secrets = [];
		mockPi = createMockPi();
		registerTools(
			mockPi,
			() => secrets,
			(s) => {
				secrets = s;
			},
		);
	});

	describe("op_vault_list", () => {
		it("returns vault list text", async () => {
			vi.spyOn(opModule, "opVaultList").mockResolvedValue([
				{ id: "v1", name: "Private" },
				{ id: "v2", name: "Work" },
			]);
			const tool = getTool(mockPi, "op_vault_list");
			expect(tool).toBeDefined();
			const result = (await tool?.execute?.()) as ToolResult;
			expect(result.content[0].text).toContain("Private");
			expect(result.content[0].text).toContain("Work");
			expect(result.details.vaults).toHaveLength(2);
		});

		it("returns 'No vaults found' when empty", async () => {
			vi.spyOn(opModule, "opVaultList").mockResolvedValue([]);
			const tool = getTool(mockPi, "op_vault_list");
			const result = (await tool?.execute?.()) as ToolResult;
			expect(result.content[0].text).toBe("No vaults found.");
		});
	});

	describe("op_item_list", () => {
		it("returns items for a vault", async () => {
			vi.spyOn(opModule, "opItemList").mockResolvedValue([
				{ id: "i1", title: "API Key" },
			]);
			const tool = getTool(mockPi, "op_item_list");
			const result = (await tool?.execute?.("", {
				vault: "Private",
			})) as ToolResult;
			expect(result.content[0].text).toContain("API Key");
			expect(result.details.vault).toBe("Private");
		});

		it("returns 'No items found' when empty", async () => {
			vi.spyOn(opModule, "opItemList").mockResolvedValue([]);
			const tool = getTool(mockPi, "op_item_list");
			const result = (await tool?.execute?.("", {
				vault: "Private",
			})) as ToolResult;
			expect(result.content[0].text).toBe("No items found.");
		});
	});

	describe("op_item_get", () => {
		it("returns item details with fields and sections", async () => {
			vi.spyOn(opModule, "opItemGet").mockResolvedValue({
				id: "i1",
				title: "Secret App Password",
				fields: [
					{
						id: "f1",
						label: "password",
						type: "CONCEALED",
						purpose: "password",
					},
					{ id: "f2", label: "email", type: "STRING" },
				],
				sections: [{ id: "s1", label: "Login" }],
			});
			const tool = getTool(mockPi, "op_item_get");
			const result = (await tool?.execute?.("", {
				vault: "Private",
				item: "Secret App",
			})) as ToolResult;
			expect(result.content[0].text).toContain("Title: Secret App Password");
			expect(result.content[0].text).toContain("Fields:");
			expect(result.content[0].text).toContain("purpose: password");
			expect(result.content[0].text).toContain("Sections:");
			// Ensure field values are stripped from details
			expect(result.details.item?.fields[0]).not.toHaveProperty("value");
		});

		it("works without sections", async () => {
			vi.spyOn(opModule, "opItemGet").mockResolvedValue({
				id: "i1",
				title: "Simple Item",
				fields: [{ id: "f1", label: "url", type: "STRING" }],
			});
			const tool = getTool(mockPi, "op_item_get");
			const result = (await tool?.execute?.("", {
				vault: "Private",
				item: "Simple",
			})) as ToolResult;
			expect(result.content[0].text).not.toContain("Sections:");
		});
	});

	describe("op_inject", () => {
		it("adds a new secret reference", async () => {
			const tool = getTool(mockPi, "op_inject");
			const result = (await tool?.execute?.("", {
				name: "DB_PASS",
				reference: "op://Private/DB/password",
			})) as ToolResult;
			expect(secrets).toHaveLength(1);
			expect(secrets[0].name).toBe("DB_PASS");
			expect(result.content[0].text).toContain("DB_PASS");
		});

		it("replaces existing secret with same name", async () => {
			secrets = [{ name: "DB_PASS", reference: "op://vault/old" }];
			const tool = getTool(mockPi, "op_inject");
			await (tool?.execute?.("", {
				name: "DB_PASS",
				reference: "op://Private/new/password",
			}) as Promise<ToolResult>);
			expect(secrets).toHaveLength(1);
			expect(secrets[0].reference).toBe("op://Private/new/password");
		});

		it("preserves description", async () => {
			const tool = getTool(mockPi, "op_inject");
			await (tool?.execute?.("", {
				name: "API_KEY",
				reference: "op://Vault/Key/field",
				description: "Production API key",
			}) as Promise<ToolResult>);
			expect(secrets[0].description).toBe("Production API key");
		});
	});

	describe("op_env", () => {
		it("returns 'No injected secrets' when empty", async () => {
			const tool = getTool(mockPi, "op_env");
			const result = (await tool?.execute?.("")) as ToolResult;
			expect(result.content[0].text).toBe("No injected secrets.");
		});

		it("returns export statements for each secret", async () => {
			secrets = [
				{ name: "A", reference: "op://v/i/f" },
				{ name: "B", reference: "op://V/I/G", description: "secret B" },
			];
			const tool = getTool(mockPi, "op_env");
			const result = (await tool?.execute?.("")) as ToolResult;
			expect(result.content[0].text).toContain('export A="op://v/i/f"');
			expect(result.content[0].text).toContain(
				'export B="op://V/I/G" # secret B',
			);
		});
	});
});
