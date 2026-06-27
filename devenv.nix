{ pkgs, lib, config, inputs, ... }:

let
  projectRoot = builtins.toString ./.;

  # Discover all packages in the repo that have pi extensions
  repoPluginNames = lib.attrNames
    (lib.filterAttrs
      (name: type: type == "directory" && builtins.pathExists (projectRoot + "/packages/${name}/src/index.ts"))
      (builtins.readDir (projectRoot + "/packages")));

  # Build the merged pi agent directory
  piDevSetup = pkgs.writeShellScriptBin "pi-dev-setup" ''
    set -euo pipefail

    # Always use the project-local dev agent dir.
    # The user can override by passing an explicit path as the first argument.
    AGENT_DIR="''${1:-$PWD/.devenv/pi-agent}"
    SYSTEM_AGENT="$HOME/.pi/agent"
    PLUGINS=''${PI_DEV_PLUGINS:-all}

    echo "Setting up pi dev environment at $AGENT_DIR"
    mkdir -p "$AGENT_DIR"

    # Helper: symlink directory contents, skipping conflicts
    link_dir() {
      local src="$1"
      local dst="$2"
      mkdir -p "$dst"
      if [[ -d "$src" ]]; then
        for item in "$src"/*; do
          [[ -e "$item" ]] || continue
          local name=$(basename "$item")
          # Skip if destination already exists (repo wins)
          [[ -e "$dst/$name" ]] && continue
          ln -sf "$item" "$dst/$name"
        done
      fi
    }

    # 1. Core config files: copy so we can mutate packages list
    for f in settings.json models.json keybindings.json SYSTEM.md APPEND_SYSTEM.md; do
      if [[ -f "$SYSTEM_AGENT/$f" && ! -f "$AGENT_DIR/$f" ]]; then
        cp "$SYSTEM_AGENT/$f" "$AGENT_DIR/$f"
      fi
    done

    # 2. Merge packages from settings.json: remove any repo plugins from system packages
    if [[ -f "$AGENT_DIR/settings.json" ]]; then
      ${pkgs.jq}/bin/jq '
        if has("packages") then
          .packages |= map(select(
            . as $pkg
            | $pkg
            | test("^npm:")
            | not
            or (
                $pkg
                | sub("^npm:"; "")
                | split("@")[0]
                | IN($repoPlugins[])
                | not
              )
          ))
        else
          .
        end
      ' --argjson repoPlugins '${builtins.toJSON repoPluginNames}' \
        "$AGENT_DIR/settings.json" > "$AGENT_DIR/settings.json.tmp" \
        && mv "$AGENT_DIR/settings.json.tmp" "$AGENT_DIR/settings.json"
    fi

    # 3. Directories we want to merge (skills, prompts, themes, sessions)
    for dir in skills prompts themes sessions; do
      link_dir "$SYSTEM_AGENT/$dir" "$AGENT_DIR/$dir"
    done

    # 3b. Link repo-local skills into the dev agent dir
    if [[ -d "${projectRoot}/.pi/skills" ]]; then
      mkdir -p "$AGENT_DIR/skills"
      for skill in "${projectRoot}/.pi/skills"/*; do
        [[ -d "$skill" ]] || continue
        name=$(basename "$skill")
        dst="$AGENT_DIR/skills/$name"
        if [[ -e "$dst" ]]; then
          echo "  ! skill $name already exists (skipping repo version)"
          continue
        fi
        ln -sf "$skill" "$dst"
        echo "  + skill $name"
      done
    fi

    # 4. Extensions: system extensions first, then overlay repo plugins
    mkdir -p "$AGENT_DIR/extensions"
    link_dir "$SYSTEM_AGENT/extensions" "$AGENT_DIR/extensions"

    # Link selected repo plugins into extensions
    for plugin in ${builtins.toString repoPluginNames}; do
      src="${projectRoot}/packages/$plugin/src/index.ts"
      dst="$AGENT_DIR/extensions/$plugin"
      if [[ "$PLUGINS" == "all" || "$PLUGINS" == *"$plugin"* ]]; then
        mkdir -p "$dst"
        ln -sf "$src" "$dst/index.ts"
        echo "  + $plugin"
      elif [[ -L "$dst/index.ts" ]]; then
        rm "$dst/index.ts"
        rmdir "$dst" 2>/dev/null || true
        echo "  - $plugin"
      fi
    done

    # 5. NPM packages: symlink system ones (repo plugins will shadow via extensions)
    link_dir "$SYSTEM_AGENT/npm" "$AGENT_DIR/npm"
    link_dir "$SYSTEM_AGENT/git" "$AGENT_DIR/git"

    echo "Done. $AGENT_DIR ready."
  '';

  # Run pi with the dev agent dir
  piDev = pkgs.writeShellScriptBin "pi-dev" ''
    set -euo pipefail

    # Force project-local dev agent dir, overriding any external env var.
    AGENT_DIR="$PWD/.devenv/pi-agent"

    # Auto-setup if needed or forced
    if [[ ! -d "$AGENT_DIR" || "''${PI_DEV_FORCE_SETUP:-}" == "1" ]]; then
      pi-dev-setup "$AGENT_DIR"
    fi

    export PI_CODING_AGENT_DIR="$AGENT_DIR"
    exec pi "$@"
  '';

  # Quick test: run pi with a single extension directly (no config merge)
  piDevExt = pkgs.writeShellScriptBin "pi-dev-ext" ''
    set -euo pipefail

    if [[ $# -lt 1 ]]; then
      echo "Usage: pi-dev-ext <plugin-name> [pi-args...]"
      echo "Available plugins: ${builtins.toString repoPluginNames}"
      exit 1
    fi

    plugin="$1"
    shift
    ext="${projectRoot}/packages/$plugin/src/index.ts"

    if [[ ! -f "$ext" ]]; then
      echo "Unknown plugin: $plugin"
      echo "Available: ${builtins.toString repoPluginNames}"
      exit 1
    fi

    exec pi --extension "$ext" "$@"
  '';
in
{
  packages = with pkgs; [
    nodejs_22
    typescript
    jq
    piDevSetup
    piDev
    piDevExt
  ];

  languages.typescript.enable = true;

  scripts = {
    # Run pi with all repo plugins active
    "pi-all".exec = ''
      export PI_DEV_PLUGINS=all
      exec pi-dev "$@"
    '';

    # Run pi with only yaks plugin
    "pi-yaks".exec = ''
      export PI_DEV_PLUGINS=pi-plugin-yaks
      exec pi-dev "$@"
    '';

    # Run pi with only sessions plugin
    "pi-sessions".exec = ''
      export PI_DEV_PLUGINS=pi-plugin-sessions
      exec pi-dev "$@"
    '';

    # Run pi with both plugins (explicit)
    "pi-both".exec = ''
      export PI_DEV_PLUGINS="pi-plugin-yaks,pi-plugin-sessions"
      exec pi-dev "$@"
    '';

    # Run pi with only docs plugin
    "pi-docs".exec = ''
      export PI_DEV_PLUGINS=pi-plugin-docs
      exec pi-dev "$@"
    '';

    # Run pi with only devenv plugin
    "pi-devenv".exec = ''
      export PI_DEV_PLUGINS=pi-plugin-devenv
      exec pi-dev "$@"
    '';

    # Run pi with only op plugin
    "pi-op".exec = ''
      export PI_DEV_PLUGINS=pi-plugin-op
      exec pi-dev "$@"
    '';

    # Quick typecheck of all packages (informational; pi types are runtime-only)
    "tc".exec = ''
      for pkg in packages/*/; do
        if [[ -f "$pkg/tsconfig.json" ]]; then
          echo "Typechecking $pkg..."
          (cd "$pkg" && tsc --noEmit 2>/dev/null) || echo "  (skipped — install pi deps or run inside pi context)"
        fi
      done
    '';
  };

  tasks = {
    "check:lint" = {
      description = "Lint and typecheck all packages";
      exec = ''
        echo "=== Linting ==="
        npm run lint
        echo "=== Typechecking (informational) ==="
        tc
        echo "=== Done ==="
      '';
    };

    "check:test" = {
      description = "Run unit tests across all packages";
      exec = ''
        npm run test --workspaces
      '';
    };

    "check:coverage" = {
      description = "Run tests with coverage thresholds";
      exec = ''
        npm run test:coverage
      '';
    };

    "check:all" = {
      description = "Run lint, typecheck, tests, and build";
      exec = ''
        echo "=== Lint ==="
        npm run lint
        echo "=== Typecheck ==="
        npm run typecheck --workspaces
        echo "=== Test with coverage ==="
        npm run test:coverage
        echo "=== Build ==="
        npm run build --workspaces
        echo "=== Done ==="
      '';
    };

    "pi:dev" = {
      description = "Launch pi with all repo plugins (merged with local config)";
      exec = ''
        export PI_DEV_PLUGINS=all
        exec pi-dev
      '';
    };

    "pi:dev-yaks" = {
      description = "Launch pi with only pi-plugin-yaks";
      exec = ''
        export PI_DEV_PLUGINS=pi-plugin-yaks
        exec pi-dev
      '';
    };

    "pi:dev-sessions" = {
      description = "Launch pi with only pi-plugin-sessions";
      exec = ''
        export PI_DEV_PLUGINS=pi-plugin-sessions
        exec pi-dev
      '';
    };

    "pi:dev-docs" = {
      description = "Launch pi with only pi-plugin-docs";
      exec = ''
        export PI_DEV_PLUGINS=pi-plugin-docs
        exec pi-dev
      '';
    };

    "pi:dev-devenv" = {
      description = "Launch pi with only pi-plugin-devenv";
      exec = ''
        export PI_DEV_PLUGINS=pi-plugin-devenv
        exec pi-dev
      '';
    };

    "pi:dev-op" = {
      description = "Launch pi with only pi-plugin-op";
      exec = ''
        export PI_DEV_PLUGINS=pi-plugin-op
        exec pi-dev
      '';
    };

    "pi:clean" = {
      description = "Remove merged pi-agent dev directory";
      exec = ''
        rm -rf "$PWD/.devenv/pi-agent"
        echo "Cleaned .devenv/pi-agent"
      '';
    };
  };

  enterShell = ''
    echo "✦ pi-plugins dev environment"
    echo ""
    echo "  Repo plugins: ${builtins.toString repoPluginNames}"
    echo ""
    echo "  Quick commands:"
    echo "    pi-all               pi with all repo plugins + your local config"
    echo "    pi-yaks              pi with only pi-plugin-yaks"
    echo "    pi-sessions          pi with only pi-plugin-sessions"
    echo "    pi-docs              pi with only pi-plugin-docs"
    echo "    pi-devenv            pi with only pi-plugin-devenv"
    echo "    pi-op                pi with only pi-plugin-op"
    echo "    pi-both              pi with yaks + sessions"
    echo "    pi-dev               low-level: run pi with merged config"
    echo "    pi-dev-ext <name>    run pi with single extension directly (no config merge)"
    echo "    pi-dev-setup         rebuild the merged .devenv/pi-agent directory"
    echo "    tc                   typecheck all packages"
    echo ""
    echo "  Environment variables:"
    echo "    PI_DEV_PLUGINS       Comma-separated or 'all' (default: all)"
    echo "    PI_DEV_FORCE_SETUP=1 Force rebuild of merged config"
    echo "    PI_CODING_AGENT_DIR  Points to .devenv/pi-agent when using pi-dev"
    echo ""
    echo "  Devenv tasks:"
    echo "    devenv tasks run check:lint         lint + typecheck"
    echo "    devenv tasks run check:test         run unit tests"
    echo "    devenv tasks run check:coverage     run tests with coverage thresholds"
    echo "    devenv tasks run check:all          lint + typecheck + coverage + build"
    echo "    devenv tasks run pi:dev             launch pi with all plugins"
    echo "    devenv tasks run pi:dev-yaks        launch pi with yaks only"
    echo "    devenv tasks run pi:dev-sessions    launch pi with sessions only"
    echo "    devenv tasks run pi:dev-docs        launch pi with docs only"
    echo "    devenv tasks run pi:dev-devenv      launch pi with devenv only"
    echo "    devenv tasks run pi:dev-op          launch pi with op only"
    echo "    devenv tasks run pi:clean           remove merged config"
    echo ""
    echo "  Your local pi config: $HOME/.pi/agent"
    echo "  Merged dev config:    $PWD/.devenv/pi-agent"
    echo ""
  '';
}
