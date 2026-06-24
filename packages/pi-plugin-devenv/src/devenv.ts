import { spawn } from "node:child_process";

export class DevenvError extends Error {
  constructor(
    message: string,
    public readonly command: string[],
    public readonly cwd: string,
    public readonly exitCode: number | null,
    public readonly stderr: string,
  ) {
    super(message);
  }
}

function runDevenv(cwd: string, args: string[], stdin?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn("devenv", args, {
      cwd,
      env: { ...process.env, NO_COLOR: "1" },
    });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    proc.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    if (stdin !== undefined) {
      proc.stdin.write(stdin);
      proc.stdin.end();
    }

    proc.on("close", (code) => {
      if (code !== 0) {
        reject(
          new DevenvError(
            `devenv ${args.join(" ")} failed: ${stderr.trim() || stdout.trim() || `exit code ${code}`}`,
            args,
            cwd,
            code,
            stderr,
          ),
        );
      } else {
        resolve(stdout);
      }
    });

    proc.on("error", (err) => {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        reject(
          new DevenvError(
            "devenv CLI not found. Install it: https://devenv.sh/getting-started/",
            args,
            cwd,
            null,
            "",
          ),
        );
      } else {
        reject(
          new DevenvError(
            `Failed to run devenv: ${err.message}`,
            args,
            cwd,
            null,
            "",
          ),
        );
      }
    });
  });
}

export async function devenvInfo(cwd: string): Promise<string> {
  return runDevenv(cwd, ["info"]);
}

export async function devenvTasksList(cwd: string): Promise<string> {
  return runDevenv(cwd, ["tasks", "list"]);
}

export async function devenvTasksRun(cwd: string, taskName: string): Promise<string> {
  return runDevenv(cwd, ["tasks", "run", taskName]);
}

export async function devenvTest(cwd: string): Promise<string> {
  return runDevenv(cwd, ["test"]);
}

export async function devenvBuild(cwd: string, attribute?: string): Promise<string> {
  const args = ["build"];
  if (attribute) args.push(attribute);
  return runDevenv(cwd, args);
}

export async function devenvUp(cwd: string, detached = false): Promise<string> {
  const args = ["up"];
  if (detached) args.push("-d");
  return runDevenv(cwd, args);
}

export async function devenvDown(cwd: string): Promise<string> {
  return runDevenv(cwd, ["down"]);
}

export async function devenvProcessesList(cwd: string): Promise<string> {
  return runDevenv(cwd, ["processes", "list"]);
}

export async function devenvProcessesStart(cwd: string, name?: string): Promise<string> {
  const args = ["processes", "start"];
  if (name) args.push(name);
  return runDevenv(cwd, args);
}

export async function devenvProcessesStop(cwd: string, name?: string): Promise<string> {
  const args = ["processes", "stop"];
  if (name) args.push(name);
  return runDevenv(cwd, args);
}

export async function devenvProcessesRestart(cwd: string, name: string): Promise<string> {
  return runDevenv(cwd, ["processes", "restart", name]);
}

export async function devenvProcessesLogs(cwd: string, name: string): Promise<string> {
  return runDevenv(cwd, ["processes", "logs", name]);
}

export async function devenvProcessesStatus(cwd: string, name: string): Promise<string> {
  return runDevenv(cwd, ["processes", "status", name]);
}

export async function devenvUpdate(cwd: string): Promise<string> {
  return runDevenv(cwd, ["update"]);
}

export async function devenvGc(cwd: string): Promise<string> {
  return runDevenv(cwd, ["gc"]);
}

export async function isDevenvProject(cwd: string): Promise<boolean> {
  try {
    await runDevenv(cwd, ["info"]);
    return true;
  } catch {
    return false;
  }
}
