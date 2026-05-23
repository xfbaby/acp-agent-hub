import { spawn } from 'node:child_process';

/**
 * CLI terminal handler — replaces VS Code Terminal API.
 * Executes shell commands in the user's default shell.
 */
export class CliTerminalHandler {
  async executeCommand(command: string, cwd?: string): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
    return new Promise((resolve, reject) => {
      const shell = process.platform === 'win32'
        ? { command: 'cmd.exe', args: ['/c', command] }
        : { command: '/bin/sh', args: ['-c', command] };

      const child = spawn(shell.command, shell.args, {
        cwd: cwd || process.cwd(),
        stdio: ['pipe', 'pipe', 'pipe'],
        env: process.env,
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data: Buffer) => {
        stdout += data.toString();
      });

      child.stderr?.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      child.on('error', reject);

      child.on('close', (exitCode) => {
        resolve({ stdout, stderr, exitCode });
      });
    });
  }
}
