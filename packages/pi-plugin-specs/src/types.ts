export interface SpecsConfig {
	specDir: string;
	allowedPatterns: string[];
	blockedPatterns: string[];
	templates: string[];
}

export interface SpecTemplate {
	name: string;
	label: string;
	extensions: string[];
	render: (title: string, description?: string) => string;
}

export interface SpecsPluginState {
	planModeEnabled: boolean;
}
