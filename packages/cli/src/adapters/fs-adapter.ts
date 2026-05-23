import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

/**
 * CLI file system handler — replaces VS Code workspace FS operations.
 * Agents can read/write files relative to the current working directory.
 */
export class CliFileSystemHandler {
  private allowedPaths: Set<string>;

  constructor(cwd: string) {
    this.allowedPaths = new Set([cwd]);
  }

  addAllowedPath(path: string): void {
    this.allowedPaths.add(path);
  }

  isPathAllowed(absolutePath: string): boolean {
    for (const allowed of this.allowedPaths) {
      if (absolutePath.startsWith(allowed)) return true;
    }
    return false;
  }

  async readTextFile(uri: string): Promise<string> {
    const content = await readFile(uri, 'utf-8');
    return content;
  }

  async writeTextFile(uri: string, content: string): Promise<void> {
    await writeFile(uri, content, 'utf-8');
  }

  fileExists(uri: string): boolean {
    return existsSync(uri);
  }
}
