export function getFirstRole(role?: string) {
  return role?.trim().split(/\s+/, 1)[0] || undefined
}
