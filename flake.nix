{
	description = "Pi coding agent plugins - extensions and skills";

	inputs = {
		nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
	};

	outputs = { self, nixpkgs }: {
		# Expose plugin source directories for consumption by Nix flakes.
		# Consumers must copy the full directory (not just the entry file)
		# so that relative imports (e.g. ./commands.js) resolve correctly.
		extensions = {
			pi-plugin-devenv = ./packages/pi-plugin-devenv/src;
			pi-plugin-docs = ./packages/pi-plugin-docs/src;
			pi-plugin-op = ./packages/pi-plugin-op/src;
			pi-plugin-repos = ./packages/pi-plugin-repos/src;
			pi-plugin-sessions = ./packages/pi-plugin-sessions/src;
			pi-plugin-yaks = ./packages/pi-plugin-yaks/src;
		};

		skills = {
			op = ./.pi/skills/op;
		};
	};
}
