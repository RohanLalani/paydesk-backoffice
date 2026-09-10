export const redemptionModes = ["PRODUCTS", "CASHBACK", "BOTH"] as const;

export type PointsRedemptionMode = (typeof redemptionModes)[number];

export type PointsProgramConfiguration = {
  name: string;
  pointsEarned: number;
  spendThresholdCents: number;
  pointValueCents: number;
  redemptionMode: PointsRedemptionMode;
  cashbackStoreWide: boolean;
  eligibleProductIds: string[];
};

export function requiresEligibleItems(configuration: Pick<PointsProgramConfiguration, "cashbackStoreWide" | "redemptionMode">) {
  return (
    configuration.redemptionMode === "PRODUCTS" ||
    configuration.redemptionMode === "BOTH" ||
    (configuration.redemptionMode === "CASHBACK" && !configuration.cashbackStoreWide)
  );
}

export function calculatePointsEarned(eligibleSpendCents: number, configuration: PointsProgramConfiguration) {
  if (configuration.spendThresholdCents <= 0 || configuration.pointsEarned <= 0) {
    return 0;
  }

  return Math.floor(eligibleSpendCents / configuration.spendThresholdCents) * configuration.pointsEarned;
}

export function calculateProductRedemptionPointsCost(productPriceCents: number, configuration: PointsProgramConfiguration) {
  if (configuration.pointValueCents <= 0) {
    return 0;
  }

  return Math.ceil(productPriceCents / configuration.pointValueCents);
}

export function parseMoneyToCents(value: string) {
  const trimmed = value.trim();

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }

  const [dollars, cents = ""] = trimmed.split(".");
  const totalCents = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));

  return Number.isSafeInteger(totalCents) && totalCents > 0 ? totalCents : null;
}

export function centsToMoneyInput(cents: number) {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}
