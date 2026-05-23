/** Suppress known ESM/CJS interop noise from @agentclientprotocol/sdk on Windows. */
function isAcpSdkInteropWarning(warning: Error): boolean {
  if (warning.name !== 'ExperimentalWarning') {
    return false;
  }
  const msg = warning.message || '';
  return (
    msg.includes('agentclientprotocol') ||
    msg.includes('ConnectionManager.js is loading ES Module')
  );
}

process.on('warning', (warning) => {
  if (isAcpSdkInteropWarning(warning)) {
    return;
  }
  console.warn(warning.message);
});
