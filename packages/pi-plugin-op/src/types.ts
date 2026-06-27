/**
 * A secret reference injected into the session for reuse
 */
export interface InjectedSecret {
	name: string;
	reference: string;
	description?: string;
}

/**
 * Persisted plugin state stored via pi.appendEntry
 */
export interface OpPluginState {
	injectedSecrets: InjectedSecret[];
}

/**
 * Vault as returned by `op vault list --format=json`
 */
export interface OpVault {
	id: string;
	name: string;
}

/**
 * Item as returned by `op item list --format=json`
 */
export interface OpItem {
	id: string;
	title: string;
}

/**
 * Field inside an item as returned by `op item get --format=json`
 */
export interface OpItemField {
	id: string;
	label: string;
	type: string;
	value?: string;
	purpose?: string;
}

/**
 * Section inside an item as returned by `op item get --format=json`
 */
export interface OpItemSection {
	id: string;
	label: string;
}

/**
 * Item detail as returned by `op item get --format=json`
 */
export interface OpItemDetail {
	id: string;
	title: string;
	fields: OpItemField[];
	sections?: OpItemSection[];
}
