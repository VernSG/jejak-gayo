import crypto from 'node:crypto';
import { db } from '../connection';

export type LotStatus = 'DRAFT' | 'CHECKING' | 'READY' | 'NEEDS_ACTION';

export interface LotRow {
  id: string;
  cooperative_id: string;
  lot_code: string;
  harvest_season: string;
  status: LotStatus;
  created_at: string;
}

export function listLots(cooperativeId: string): Array<
  LotRow & {
    plot_count: number;
    green_count: number;
    yellow_count: number;
    red_count: number;
  }
> {
  return db()
    .prepare(
      `SELECT l.*,
         (SELECT COUNT(*) FROM lot_plots lp WHERE lp.lot_id = l.id) AS plot_count,
         COALESCE((
           SELECT SUM(CASE WHEN c.light = 'GREEN' THEN 1 ELSE 0 END)
           FROM checks c
           WHERE c.lot_id = l.id
             AND c.run_id = (SELECT cr.id FROM check_runs cr WHERE cr.lot_id = l.id AND cr.state = 'DONE' ORDER BY cr.started_at DESC, cr.rowid DESC LIMIT 1)
         ), 0) AS green_count,
         COALESCE((
           SELECT SUM(CASE WHEN c.light = 'YELLOW' THEN 1 ELSE 0 END)
           FROM checks c
           WHERE c.lot_id = l.id
             AND c.run_id = (SELECT cr.id FROM check_runs cr WHERE cr.lot_id = l.id AND cr.state = 'DONE' ORDER BY cr.started_at DESC, cr.rowid DESC LIMIT 1)
         ), 0) AS yellow_count,
         COALESCE((
           SELECT SUM(CASE WHEN c.light = 'RED' THEN 1 ELSE 0 END)
           FROM checks c
           WHERE c.lot_id = l.id
             AND c.run_id = (SELECT cr.id FROM check_runs cr WHERE cr.lot_id = l.id AND cr.state = 'DONE' ORDER BY cr.started_at DESC, cr.rowid DESC LIMIT 1)
         ), 0) AS red_count
       FROM lots l
       WHERE l.cooperative_id = ?
       ORDER BY l.created_at DESC`,
    )
    .all(cooperativeId) as Array<
    LotRow & {
      plot_count: number;
      green_count: number;
      yellow_count: number;
      red_count: number;
    }
  >;
}

export function findLotById(
  lotId: string,
  cooperativeId: string,
): LotRow | undefined {
  return db()
    .prepare('SELECT * FROM lots WHERE id = ? AND cooperative_id = ?')
    .get(lotId, cooperativeId) as LotRow | undefined;
}

export function findLotByIdAnyCoop(lotId: string): LotRow | undefined {
  return db()
    .prepare('SELECT * FROM lots WHERE id = ?')
    .get(lotId) as LotRow | undefined;
}

export function createLot(input: {
  cooperativeId: string;
  lotCode: string;
  harvestSeason: string;
}): LotRow {
  const id = `lot_${crypto.randomUUID()}`;
  db()
    .prepare(
      `INSERT INTO lots (id, cooperative_id, lot_code, harvest_season, status)
       VALUES (?, ?, ?, ?, 'DRAFT')`,
    )
    .run(id, input.cooperativeId, input.lotCode, input.harvestSeason);
  return findLotById(id, input.cooperativeId)!;
}

export function updateLotStatus(lotId: string, status: LotStatus): void {
  db().prepare('UPDATE lots SET status = ? WHERE id = ?').run(status, lotId);
}
