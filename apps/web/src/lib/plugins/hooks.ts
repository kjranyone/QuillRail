type HookCallback = (...args: any[]) => any;

interface HookItem {
  callback: HookCallback;
  priority: number;
}

export class HookSystem {
  private actions: Map<string, HookItem[]> = new Map();
  private filters: Map<string, HookItem[]> = new Map();
  private registeredPlugins: Set<string> = new Set();

  isPluginRegistered(name: string) {
    return this.registeredPlugins.has(name);
  }

  markPluginRegistered(name: string) {
    this.registeredPlugins.add(name);
  }

  addAction(hookName: string, callback: (...args: any[]) => void | Promise<void>, priority = 10) {
    if (!this.actions.has(hookName)) {
      this.actions.set(hookName, []);
    }
    this.actions.get(hookName)!.push({ callback, priority });
    this.actions.get(hookName)!.sort((a, b) => a.priority - b.priority);
  }

  async doAction(hookName: string, ...args: any[]) {
    const hooks = this.actions.get(hookName);
    if (hooks) {
      for (const hook of hooks) {
        await hook.callback(...args);
      }
    }
  }

  addFilter<T = any>(hookName: string, callback: (value: T, ...args: any[]) => T | Promise<T>, priority = 10) {
    if (!this.filters.has(hookName)) {
      this.filters.set(hookName, []);
    }
    this.filters.get(hookName)!.push({ callback, priority });
    this.filters.get(hookName)!.sort((a, b) => a.priority - b.priority);
  }

  async applyFilters<T = any>(hookName: string, value: T, ...args: any[]): Promise<T> {
    const hooks = this.filters.get(hookName);
    if (!hooks) return value;

    let filteredValue = value;
    for (const hook of hooks) {
      filteredValue = await hook.callback(filteredValue, ...args);
    }
    return filteredValue;
  }
}

export const hooks = new HookSystem();
