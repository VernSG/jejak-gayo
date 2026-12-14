import { db } from '../connection';

export function insertAuditLog(input: {
  actorId: string | null;
  action: 'IMPORT' | 'CHECK' | 'EXPORT' | 'CONSENT_CHANGE' | 'DELETE' | 'LOGIN';
  entity: string;
  entityId: string;
  meta?: Record<string, unknown>;
}): void {
  db()
    .prepare(
      `INSERT INTO audit_log (actor_id, action, entity, entity_id, meta_json)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      input.actorId,
      input.action,
      input.entity,
      input.entityId,
      input.meta ? JSON.stringify(input.meta) : null,
    );
}
