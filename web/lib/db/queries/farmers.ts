import crypto from 'node:crypto';
import { db } from '../connection';
import { insertAuditLog } from './audit';

export type ConsentStatus = 'PENDING' | 'GRANTED' | 'REVOKED';

export interface FarmerRow {
  id: string;
  cooperative_id: string;
  member_code: string;
  full_name: string;
  village: string | null;
  consent_status: ConsentStatus;
  name_consent: number;
  consent_at: string | null;
  created_at: string;
}

export function listFarmers(cooperativeId: string): FarmerRow[] {
  return db()
    .prepare(
      `SELECT id, cooperative_id, member_code, full_name, village, consent_status, name_consent, consent_at, created_at
       FROM farmers
       WHERE cooperative_id = ?
       ORDER BY member_code ASC`,
    )
    .all(cooperativeId) as FarmerRow[];
}

export function findFarmerById(
  farmerId: string,
  cooperativeId: string,
): FarmerRow | undefined {
  return db()
    .prepare(
      `SELECT id, cooperative_id, member_code, full_name, village, consent_status, name_consent, consent_at, created_at
       FROM farmers
       WHERE id = ? AND cooperative_id = ?`,
    )
    .get(farmerId, cooperativeId) as FarmerRow | undefined;
}

export function findFarmerByMemberCode(
  cooperativeId: string,
  memberCode: string,
): FarmerRow | undefined {
  return db()
    .prepare(
      `SELECT id, cooperative_id, member_code, full_name, village, consent_status, name_consent, consent_at, created_at
       FROM farmers
       WHERE cooperative_id = ? AND member_code = ?`,
    )
    .get(cooperativeId, memberCode) as FarmerRow | undefined;
}

export function createFarmer(input: {
  cooperativeId: string;
  memberCode: string;
  fullName: string;
  village?: string | null;
  consentStatus?: ConsentStatus;
  nameConsent?: boolean;
}): FarmerRow {
  const id = `frm_${crypto.randomUUID()}`;
  const status = input.consentStatus ?? 'PENDING';
  const nameConsent = input.nameConsent ? 1 : 0;
  const consentAt = status === 'PENDING' ? null : new Date().toISOString();
  db()
    .prepare(
      `INSERT INTO farmers (id, cooperative_id, member_code, full_name, village, consent_status, name_consent, consent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.cooperativeId,
      input.memberCode,
      input.fullName,
      input.village ?? null,
      status,
      nameConsent,
      consentAt,
    );
  return findFarmerById(id, input.cooperativeId)!;
}

/**
 * K-02: Pencabutan (REVOKED) menghapus semua baris kebun petani itu
 * (cascade ke lot_plots, checks, sanitizer_issues), baris petani tetap REVOKED,
 * tercatat di audit_log (CONSENT_CHANGE + DELETE) tanpa koordinat.
 */
export function updateFarmerConsent(input: {
  farmerId: string;
  cooperativeId: string;
  actorId: string;
  consentStatus: ConsentStatus;
  nameConsent?: boolean;
}): { farmer: FarmerRow; deletedPlots: number } | null {
  const existing = findFarmerById(input.farmerId, input.cooperativeId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextNameConsent =
    input.nameConsent === undefined
      ? existing.name_consent
      : input.nameConsent
        ? 1
        : 0;

  let deletedPlots = 0;

  db().transaction(() => {
    db()
      .prepare(
        `UPDATE farmers
         SET consent_status = ?, name_consent = ?, consent_at = ?
         WHERE id = ? AND cooperative_id = ?`,
      )
      .run(
        input.consentStatus,
        nextNameConsent,
        now,
        input.farmerId,
        input.cooperativeId,
      );

    insertAuditLog({
      actorId: input.actorId,
      action: 'CONSENT_CHANGE',
      entity: 'farmer',
      entityId: input.farmerId,
      meta: {
        from: existing.consent_status,
        to: input.consentStatus,
        name_consent: nextNameConsent === 1,
      },
    });

    if (input.consentStatus === 'REVOKED') {
      const plotRows = db()
        .prepare('SELECT id, plot_code FROM plots WHERE farmer_id = ?')
        .all(input.farmerId) as Array<{ id: string; plot_code: string }>;
      deletedPlots = plotRows.length;
      if (deletedPlots > 0) {
        db().prepare('DELETE FROM plots WHERE farmer_id = ?').run(input.farmerId);
        insertAuditLog({
          actorId: input.actorId,
          action: 'DELETE',
          entity: 'plots_by_farmer',
          entityId: input.farmerId,
          meta: {
            reason: 'CONSENT_REVOKED',
            deleted_count: deletedPlots,
            plot_ids: plotRows.map((p) => p.id),
          },
        });
      }
    }
  })();

  return {
    farmer: findFarmerById(input.farmerId, input.cooperativeId)!,
    deletedPlots,
  };
}
