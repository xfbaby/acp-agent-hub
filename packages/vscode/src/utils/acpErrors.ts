import { RequestError } from '@agentclientprotocol/sdk';

export function formatAcpError(error: unknown): string {
  if (error instanceof RequestError) {
    const details =
      error.data &&
      typeof error.data === 'object' &&
      'details' in error.data &&
      error.data.details != null
        ? String(error.data.details)
        : undefined;
    return details ? `${error.message} (${details})` : error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
