/**
 * Simple streaming spinner for CLI.
 * Uses ora when available, falls back to inline dots.
 */

let oraInstance: any = null;

export async function startSpinner(text: string): Promise<{ stop: (finalText?: string) => void }> {
  try {
    const ora = await import('ora');
    oraInstance = ora.default({ text, color: 'cyan' }).start();
    return {
      stop: (finalText?: string) => {
        if (finalText) {
          oraInstance.succeed(finalText);
        } else {
          oraInstance.stop();
        }
        oraInstance = null;
      },
    };
  } catch {
    // fallback: write a dot every second
    let dots = 0;
    const interval = setInterval(() => {
      process.stderr.write('.');
      dots++;
    }, 1000);

    return {
      stop: (finalText?: string) => {
        clearInterval(interval);
        if (finalText) {
          process.stderr.write(` ${finalText}\n`);
        } else {
          process.stderr.write('\n');
        }
      },
    };
  }
}
