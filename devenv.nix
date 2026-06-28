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
          [[ -e "$dst/$name" ]] && continue
          ln -sf "$item" "$dst/$name"
        done
      fi
    }

    # Core config files: copy so we can mutate packages list
    for f in settings.json models.json keybindings.json SYSTEM.md APPEND_SYSTEM.md; do
      if [[ -f "$SYSTEM_AGENT/$f" && ! -f "$AGENT_DIR/$f" ]]; then
        cp "$SYSTEM_AGENT/$f" "$AGENT_DIR/$f"
      fi
    done

    # Merge packages from settings.json: remove repo plugins from system packages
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

    # Merge directories (skills, prompts, themes, sessions)
    for dir in skills prompts themes sessions; do
      link_dir "$SYSTEM_AGENT/$dir" "$AGENT_DIR/$dir"
    done

    # Link repo-local skills
    if [[ -d "${projectRoot}/.pi/skills" ]]; then
      mkdir -p "$AGENT_DIR/skills"
      for skill in "${projectRoot}/.pi/skills"/*; do
        [[ -d "$skill" ]] || continue
        name=$(basename "$skill")
        dst="$AGENT_DIR/skills/$name"
        if [[ -e "$dst" ]]; then
          echo "  ! skill $name already exists (skipping)"
          continue
        fi
        ln -sf "$skill" "$dst"
        echo "  + skill $name"
      done
    fi

    # Extensions: system first, then overlay repo plugins
    mkdir -p "$AGENT_DIR/extensions"
    link_dir "$SYSTEM_AGENT/extensions" "$AGENT_DIR/extensions"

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

    # NPM / git packages
    link_dir "$SYSTEM_AGENT/npm" "$AGENT_DIR/npm"
    link_dir "$SYSTEM_AGENT/git" "$AGENT_DIR/git"

    echo "Done. $AGENT_DIR ready."
  '';

  # Run pi with the dev agent dir
  piDev = pkgs.writeShellScriptBin "pi-dev" ''
    set -euo pipefail

    AGENT_DIR="$PWD/.devenv/pi-agent"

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
      echo "Available: ${builtins.toString repoPluginNames}"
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

  tasks = {
    "check:lint" = {
      description = "Lint and typecheck all packages";
      exec = ''
        echo "=== Lint ==="
        npm run lint
        echo "=== Typecheck ==="
        npm run typecheck --workspaces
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
      description = "Launch pi with repo plugins merged into local config";
      exec = ''
        export PI_DEV_PLUGINS=all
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
    echo "  Plugins: ${builtins.toString repoPluginNames}"
    echo ""
    echo "  Commands:"
    echo "    pi-dev                 Launch pi with all repo plugins (default)"
    echo "    PI_DEV_PLUGINS=pi-plugin-foo pi-dev   Launch with one plugin"
    echo "    PI_DEV_PLUGINS=\"a,b\" pi-dev          Launch with multiple"
    echo "    pi-dev-ext <name>      Run single extension (no config merge)"
    echo "    pi-dev-setup           Rebuild .devenv/pi-agent"
    echo ""
    echo "  Tasks:"
    echo "    devenv tasks run check:lint      lint + typecheck"
    echo "    devenv tasks run check:test      unit tests"
    echo "    devenv tasks run check:coverage  tests with coverage"
    echo "    devenv tasks run check:all       lint + typecheck + coverage + build"
    echo "    devenv tasks run pi:dev          launch pi"
    echo "    devenv tasks run pi:clean        clean merged config"
    echo ""
    echo "  Local config:  $HOME/.pi/agent"
    echo "  Dev config:    $PWD/.devenv/pi-agent"
    echo ""
  '';
}
