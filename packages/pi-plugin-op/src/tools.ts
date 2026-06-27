import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { opItemGet, opItemList, opVaultList } from "./op.js";
import type { InjectedSecret } from "./types.js";

const VAULT_PARAM = Type.String({ description: "Vault name or ID" });

const OP_VAULT_LIST_PARAMS = Type.Object({});

const OP_ITEM_LIST_PARAMS = Type.Object({
	vault: VAULT_PARAM,
});

const OP_ITEM_GET_PARAMS = Type.Object({
	vault: VAULT_PARAM,
	item: Type.String({ description: "Item name or ID" }),
});

const OP_INJECT_PARAMS = Type.Object({
	name: Type.String({
		description: "Environment variable name or alias for this secret",
	}),
	reference: Type.String({
		description:
			"Secret reference in op:// format (e.g., op://vault/item/field)",
	}),
	description: Type.Optional(
		Type.String({ description: "Optional description" }),
	),
});

const OP_ENV_PARAMS = Type.Object({});

export function registerTools(
	pi: ExtensionAPI,
	getInjectedSecrets: () => InjectedSecret[],
	setInjectedSecrets: (secrets: InjectedSecret[]) => void,
) {
	pi.registerTool({
		name: "op_vault_list",
		label: "1Password Vault List",
		description: "List all available 1Password vaults.",
		parameters: OP_VAULT_LIST_PARAMS,
		promptSnippet: "List 1Password vaults",
		async execute() {
			const vaults = await opVaultList();
			const text = vaults.map((v) => `- ${v.name} (id: ${v.id})`).join("\n");
			return {
				content: [{ type: "text", text: text || "No vaults found." }],
				details: { vaults },
			};
		},
	});

	pi.registerTool({
		name: "op_item_list",
		label: "1Password Item List",
		description: "List items in a 1Password vault.",
		parameters: OP_ITEM_LIST_PARAMS,
		promptSnippet: "List 1Password items in a vault",
		async execute(_toolCallId, params) {
			const items = await opItemList(params.vault);
			const text = items.map((i) => `- ${i.title} (id: ${i.id})`).join("\n");
			return {
				content: [{ type: "text", text: text || "No items found." }],
				details: { vault: params.vault, items },
			};
		},
	});

	pi.registerTool({
		name: "op_item_get",
		label: "1Password Item Get",
		description:
			"Get details of a 1Password item including fields and sections. Use this to discover the correct field name for a secret reference.",
		parameters: OP_ITEM_GET_PARAMS,
		promptSnippet: "Get 1Password item details",
		async execute(_toolCallId, params) {
			const item = await opItemGet(params.vault, params.item);
			const lines = [`Title: ${item.title}`, `ID: ${item.id}`, "Fields:"];
			for (const field of item.fields) {
				lines.push(
					`  - ${field.label} (type: ${field.type}${field.purpose ? `, purpose: ${field.purpose}` : ""})`,
				);
			}
			if (item.sections?.length) {
				lines.push("Sections:");
				for (const section of item.sections) {
					lines.push(`  - ${section.label} (id: ${section.id})`);
				}
			}
			// Sanitize: never expose field values to the LLM
			const safeItem = {
				...item,
				fields: item.fields.map(({ value: _, ...rest }) => rest),
			};
			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: { vault: params.vault, item: safeItem },
			};
		},
	});

	pi.registerTool({
		name: "op_inject",
		label: "1Password Inject",
		description:
			"Save a secret reference with a friendly name for reuse in this session. This stores only the op:// reference, not the secret value.",
		parameters: OP_INJECT_PARAMS,
		promptSnippet: "Save a 1Password secret reference for reuse",
		async execute(_toolCallId, params) {
			const secrets = getInjectedSecrets();
			const existing = secrets.findIndex((s) => s.name === params.name);
			const newSecret: InjectedSecret = {
				name: params.name,
				reference: params.reference,
				description: params.description,
			};
			if (existing >= 0) {
				secrets[existing] = newSecret;
			} else {
				secrets.push(newSecret);
			}
			setInjectedSecrets(secrets);
			return {
				content: [
					{
						type: "text",
						text: `Injected secret reference: ${params.name}=${params.reference}`,
					},
				],
				details: { secret: newSecret },
			};
		},
	});

	pi.registerTool({
		name: "op_env",
		label: "1Password Env",
		description:
			"Show all injected secret references as shell export statements. These can be used with op run.",
		parameters: OP_ENV_PARAMS,
		promptSnippet: "Show injected 1Password secrets",
		async execute() {
			const secrets = getInjectedSecrets();
			if (secrets.length === 0) {
				return {
					content: [{ type: "text", text: "No injected secrets." }],
					details: { secrets: [] },
				};
			}
			const lines = secrets.map(
				(s) =>
					`export ${s.name}="${s.reference}"${s.description ? ` # ${s.description}` : ""}`,
			);
			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: { secrets },
			};
		},
	});
}
