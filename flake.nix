{
	description = "Pi coding agent plugins - extensions and skills";

	inputs = {
		nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
	};

	outputs = { self, nixpkgs }: {
		# Expose plugin source paths for consumption by Nix flakes.
		# The nix repo copies these into ~/.pi/agent/ at build time.
		extensions = {
			pi-plugin-devenv = ./packages/pi-plugin-devenv/src/index.ts;
			pi-plugin-docs = ./packages/pi-plugin-docs/src/index.ts;
			pi-plugin-op = ./packages/pi-plugin-op/src/index.ts;
			pi-plugin-repos = ./packages/pi-plugin-repos/src/index.ts;
			pi-plugin-sessions = ./packages/pi-plugin-sessions/src/index.ts;
			pi-plugin-yaks = ./packages/pi-plugin-yaks/src/index.ts;
		};

		skills = {
			op = ./.pi/skills/op;
		};
	};
}
