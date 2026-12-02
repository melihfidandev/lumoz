/** TanStack Query anahtarları. Kullanıcıya ait veriler kullanıcı kimliğiyle ayrışır. */
export const queryKeys = {
  balance: (userId: string | null) => ['credit_balance', userId] as const,
  effects: () => ['effects'] as const,
};
