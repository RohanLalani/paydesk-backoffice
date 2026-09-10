import { apiClient } from "@/src/lib/apiClient";
import type { PointsProgramConfiguration, PointsRedemptionMode } from "@/src/features/loyalty/pointsProgram";
import type { PriceBookProduct } from "@/src/features/products/api";

export type LoyaltyPointsProgramPayload = PointsProgramConfiguration & {
  isActive: boolean;
};

export type LoyaltyPointsProgram = LoyaltyPointsProgramPayload & {
  id: string;
  storeId: string;
  createdAt: string;
  updatedAt: string;
  eligibleProducts: PriceBookProduct[];
  eligibleProductCount?: number;
};

export type LoyaltyPointsProgramListItem = Omit<LoyaltyPointsProgram, "eligibleProductIds" | "eligibleProducts"> & {
  eligibleProductCount: number;
};

export type LoyaltyPointsProgramList = {
  items: LoyaltyPointsProgramListItem[];
  total: number;
};

export function createPointsProgram(storeId: string, payload: LoyaltyPointsProgramPayload) {
  return apiClient<LoyaltyPointsProgram>(`/stores/${storeId}/loyalty/points-programs`, {
    method: "POST",
    body: payload,
  });
}

export function updatePointsProgram(storeId: string, programId: string, payload: LoyaltyPointsProgramPayload) {
  return apiClient<LoyaltyPointsProgram>(`/stores/${storeId}/loyalty/points-programs/${programId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function getPointsProgram(storeId: string, programId: string) {
  return apiClient<LoyaltyPointsProgram>(`/stores/${storeId}/loyalty/points-programs/${programId}`);
}

export function getPointsPrograms(storeId: string) {
  return apiClient<LoyaltyPointsProgramList>(`/stores/${storeId}/loyalty/points-programs`);
}

export function formatRedemptionMode(mode: PointsRedemptionMode) {
  if (mode === "PRODUCTS") return "Products";
  if (mode === "CASHBACK") return "Cashback";
  return "Both Products + Cashback";
}
