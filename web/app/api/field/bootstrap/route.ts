import { NextResponse } from 'next/server';
import { RULES } from '@/config/rules';
import { requireSession } from '@/lib/api-utils';
import { listFarmers } from '@/lib/db/queries/farmers';
import { listLots } from '@/lib/db/queries/lots';

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const lots = listLots(auth.session.cooperativeId).map((l) => ({
    id: l.id,
    lot_code: l.lot_code,
    harvest_season: l.harvest_season,
    status: l.status,
  }));

  const farmers = listFarmers(auth.session.cooperativeId)
    .filter((f) => f.consent_status !== 'REVOKED')
    .map((f) => ({
      id: f.id,
      member_code: f.member_code,
      full_name: f.full_name,
      village: f.village,
      consent_status: f.consent_status,
    }));

  return NextResponse.json({
    fetched_at: new Date().toISOString(),
    // ADR-014: ambang hanya didefinisikan di config/rules.ts
    rules: {
      polygon_required_ha: RULES.eudr.polygonRequiredHa,
      walk_max_accuracy_m: RULES.walk.maxAccuracyM,
      walk_min_step_m: RULES.walk.minStepM,
      walk_min_points: RULES.walk.minPoints,
    },
    lots,
    farmers,
  });
}
