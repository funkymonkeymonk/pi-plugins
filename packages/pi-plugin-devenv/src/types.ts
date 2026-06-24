/**
 * Represents a discovered devenv project
 */
export interface DevenvProject {
  path: string;
  name: string;
}

/**
 * Persisted plugin state stored via pi.appendEntry
 */
export interface DevenvPluginState {
  projects: DevenvProject[];
}

/**
 * A devenv task as listed by `devenv tasks list`
 */
export interface DevenvTask {
  name: string;
  description?: string;
  command?: string;
  status?: string;
}

/**
 * A devenv process as listed by `devenv processes list`
 */
export interface DevenvProcess {
  name: string;
  status: "running" | "stopped" | "waiting" | "error" | string;
  pid?: number;
}
