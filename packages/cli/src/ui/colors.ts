export const useColor = Boolean(process.stdout.isTTY && !process.env.NO_COLOR);

export function bold(text: string): string {
  return useColor ? `\x1b[1m${text}\x1b[0m` : text;
}

export function dim(text: string): string {
  return useColor ? `\x1b[2m${text}\x1b[0m` : text;
}

export function cyan(text: string): string {
  return useColor ? `\x1b[36m${text}\x1b[0m` : text;
}

export function green(text: string): string {
  return useColor ? `\x1b[32m${text}\x1b[0m` : text;
}

export function gray(text: string): string {
  return useColor ? `\x1b[90m${text}\x1b[0m` : text;
}
