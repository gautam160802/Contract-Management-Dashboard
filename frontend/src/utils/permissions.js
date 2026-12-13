export function isAdmin(user) {
  return user?.role === 'ADMIN';
}

export function canManageContract(user, contract) {
  if (!user || !contract) return false;
  if (isAdmin(user)) return true;
  return contract.createdBy === user.id;
}

export function contractScopeLabel(user) {
  return isAdmin(user) ? 'All contracts in the organization' : 'Only contracts you created';
}
