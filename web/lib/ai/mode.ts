/** Run live yang jatuh ke cache harus berlabel "DATA TERSIMPAN" (K-06, TC-16). */
export function displayMode(runMode: string, dataSources: Array<string | null>): string {
  return runMode === 'live' && dataSources.includes('CACHE') ? 'cache' : runMode;
}
