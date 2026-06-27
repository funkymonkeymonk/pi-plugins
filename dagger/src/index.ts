import { dag, Directory, object, func, Container, Secret } from "@dagger.io/dagger";

@object()
export class PiPlugins {
	/**
	 * Run the full CI pipeline: install, typecheck, test, build
	 */
	@func()
	async ci(source: Directory): Promise<string> {
		const base = await this.nodeBase(source);

		const results: string[] = [];

		// Typecheck
		try {
			const typecheckOut = await base
				.withExec(["npm", "run", "typecheck", "--workspaces"])
				.stdout();
			results.push("✅ typecheck passed");
		} catch (e: any) {
			results.push(`⚠️  typecheck issues:\n${e.message}`);
		}

		// Test with coverage thresholds
		try {
			const testOut = await base
				.withExec(["npm", "run", "test:coverage"])
				.stdout();
			results.push("✅ test with coverage passed");
		} catch (e: any) {
			results.push(`❌ test/coverage failed:\n${e.message}`);
			throw new Error(results.join("\n"));
		}

		// Build
		try {
			const buildOut = await base
				.withExec(["npm", "run", "build", "--workspaces"])
				.stdout();
			results.push("✅ build passed");
		} catch (e: any) {
			results.push(`⚠️  build issues:\n${e.message}`);
		}

		return results.join("\n");
	}

	/**
	 * Run tests with coverage thresholds
	 */
	@func()
	async test(source: Directory): Promise<string> {
		const base = await this.nodeBase(source);
		return base.withExec(["npm", "run", "test:coverage"]).stdout();
	}

	/**
	 * Run typecheck across all packages
	 */
	@func()
	async typecheck(source: Directory): Promise<string> {
		const base = await this.nodeBase(source);
		return base.withExec(["npm", "run", "typecheck", "--workspaces"]).stdout();
	}

	/**
	 * Build all packages
	 */
	@func()
	async build(source: Directory): Promise<string> {
		const base = await this.nodeBase(source);
		return base.withExec(["npm", "run", "build", "--workspaces"]).stdout();
	}

	/**
	 * Publish packages to npm using changesets.
	 * Requires NPM_TOKEN secret.
	 */
	@func()
	async publish(source: Directory, npmToken: Secret): Promise<string> {
		const base = await this.nodeBase(source);
		return base
			.withSecretVariable("NPM_TOKEN", npmToken)
			.withExec([
				"sh", "-c",
				'echo "//registry.npmjs.org/:_authToken=$NPM_TOKEN" > ~/.npmrc && npm run publish-packages',
			])
			.stdout();
	}

	/**
	 * Base Node container with deps installed and cached node_modules
	 */
	@func()
	async nodeBase(source: Directory): Promise<Container> {
		const nodeCache = dag.cacheVolume("node-modules");
		return dag
			.container()
			.from("node:22-alpine")
			.withMountedDirectory("/app", source)
			.withMountedCache("/app/node_modules", nodeCache)
			.withWorkdir("/app")
			.withExec(["npm", "ci"]);
	}
}
