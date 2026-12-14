import { RULES } from '../config/rules';
import { closeDb } from '../lib/db/connection';
import { plotsForLot } from '../lib/db/queries/plots';

async function main() {
  const lotId = process.argv[2] ?? 'lot_dev_demo';
  const coopId = 'coop_dev_01';
  const plots = plotsForLot(lotId, coopId);
  if (plots.length === 0) {
    console.error(`Lot ${lotId} kosong atau tidak ditemukan.`);
    process.exit(1);
  }

  const payload = {
    request_id: `warmup_${Date.now()}`,
    mode: 'live',
    years: RULES.years,
    plots: plots.map((p) => ({
      plot_id: p.id,
      geom_hash: p.geom_hash,
      input_mode: p.input_mode,
      geometry: JSON.parse(p.geometry_geojson),
      buffer_m: RULES.ai.defaultBufferM,
    })),
  };

  const resp = await fetch(`${RULES.ai.serviceUrl}/v1/warmup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Key': RULES.ai.internalKey,
    },
    body: JSON.stringify(payload),
  });
  console.log('Warmup status:', resp.status, await resp.text());
  closeDb();
}

main();
