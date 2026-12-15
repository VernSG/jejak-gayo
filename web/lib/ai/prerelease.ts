/** Versi model berawalan `pra_rilis` dilatih tanpa label dari manusia (ADR-021). */
export function isPrereleaseModel(modelVersion: string | null | undefined): boolean {
  return modelVersion?.startsWith('pra_rilis') ?? false;
}
