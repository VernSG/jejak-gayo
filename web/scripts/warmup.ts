import { RULES } from '../config/rules';
import { closeDb } from '../lib/db/connection';
import { plotsForLot } from '../lib/db/queries/plots';
import { sanitizePlotRows } from '../lib/sanitizer/rows';

async function main() {
  const lotId = process.argv[2] ?? 'lot_dev_demo';
  const coopId = 'coop_dev_01';
  const all = plotsForLot(lotId, coopId);
  // Sama seperti cek lot: kebun dengan ERROR sanitizer tidak dikirim ke AI.
  const blocked = new Set(
    sanitizePlotRows(all).filter((i) => i.severity === 'ERROR').map((i) => i.plot_id),
  );
  const plots = all.filter((p) => !blocked.has(p.id));
  console.log(`${plots.length} kebun dikirim, ${blocked.size} tertahan sanitizer.`);
  if (plots.length === 0) {
    console.error(`Lot ${lotId} kosong atau tidak ditemukan.`);
    process.exit(1);
  }

  const BATCH = 50; // batas VerifyRequest.plots
  for (let i = 0; i < plots.length; i += BATCH) {
    const resp = await fetch(`${RULES.ai.serviceUrl}/v1/warmup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Key': RULES.ai.internalKey,
      },
      body: JSON.stringify({
        request_id: `warmup_${Date.now()}_${i}`,
        mode: 'live',
        years: RULES.years,
        plots: plots.slice(i, i + BATCH).map((p) => ({
          plot_id: p.id,
          geom_hash: p.geom_hash,
          input_mode: p.input_mode,
          geometry: JSON.parse(p.geometry_geojson),
          buffer_m: RULES.ai.defaultBufferM,
        })),
      }),
    });
    console.log('Warmup status:', resp.status, await resp.text());
  }
  closeDb();
}

main();
