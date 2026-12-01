/** Role binding for the reveal action. Library-agnostic: works with any RBAC source. */
export interface MaskedInputRevealPermission {
  /**
   * Roles allowed to reveal the value (any match grants access).
   * Omit to allow everyone (unless `canReveal` says otherwise).
   */
  revealRoles?: string[];
  /** The current user's roles, e.g. from your auth/RBAC context. */
  userRoles?: string[];
  /**
   * Explicit permission result (e.g. `can('secrets:reveal')`).
   * Takes precedence over `revealRoles`/`userRoles` when provided.
   */
  canReveal?: boolean;
  /** What to do with the reveal button when not permitted. Default 'hide'. */
  unauthorizedBehavior?: 'hide' | 'disable';
}

export function resolveCanReveal({
  revealRoles,
  userRoles,
  canReveal,
}: MaskedInputRevealPermission): boolean {
  if (canReveal !== undefined) return canReveal;
  if (!revealRoles || revealRoles.length === 0) return true;
  const mine = new Set((userRoles ?? []).map((r) => r.toLowerCase()));
  return revealRoles.some((r) => mine.has(r.toLowerCase()));
}
