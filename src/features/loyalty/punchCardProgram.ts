export const punchCardRewardTypes = ["PERCENTAGE_DISCOUNT", "FREE_PRODUCT"] as const;

export type PunchCardRewardType = (typeof punchCardRewardTypes)[number];

export type PunchCardProgramConfiguration = {
  name: string;
  rewardType: PunchCardRewardType;
  discountPercentage: number | null;
  freeProductId: string | null;
  requiredTransactions: number;
  minimumTransactionCents: number;
  storeWide: boolean;
  eligibleDepartmentIds: string[];
};

export function parseMoneyToCentsAllowZero(value: string) {
  const trimmed = value.trim();

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }

  const [dollars, cents = ""] = trimmed.split(".");
  const totalCents = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));

  return Number.isSafeInteger(totalCents) && totalCents >= 0 ? totalCents : null;
}

export function centsToMoneyInput(cents: number) {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

export function parsePositiveInteger(value: string) {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseDiscountPercentage(value: string) {
  const trimmed = value.trim();

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return parsed > 0 && parsed <= 100 ? parsed : null;
}
