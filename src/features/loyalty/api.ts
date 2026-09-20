import { apiClient } from "@/src/lib/apiClient";
import type { PunchCardProgramConfiguration, PunchCardRewardType } from "@/src/features/loyalty/punchCardProgram";
import type { PointsProgramConfiguration, PointsRedemptionMode } from "@/src/features/loyalty/pointsProgram";
import type { Department, PriceBookProduct } from "@/src/features/products/api";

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

export type LoyaltyPunchCardProgramPayload = PunchCardProgramConfiguration & {
  isActive: boolean;
};

export type LoyaltyPunchCardProgram = LoyaltyPunchCardProgramPayload & {
  id: string;
  storeId: string;
  createdAt: string;
  updatedAt: string;
  freeProduct: PriceBookProduct | null;
  eligibleDepartments: Department[];
  eligibleDepartmentCount?: number;
};

export type LoyaltyPunchCardProgramListItem = Omit<
  LoyaltyPunchCardProgram,
  "eligibleDepartmentIds" | "eligibleDepartments" | "freeProduct"
> & {
  rewardType: PunchCardRewardType;
  freeProductName: string | null;
  eligibleDepartmentCount: number;
};

export type LoyaltyPunchCardProgramList = {
  items: LoyaltyPunchCardProgramListItem[];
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

export function createPunchCardProgram(storeId: string, payload: LoyaltyPunchCardProgramPayload) {
  return apiClient<LoyaltyPunchCardProgram>(`/stores/${storeId}/loyalty/punch-card-programs`, {
    method: "POST",
    body: payload,
  });
}

export function updatePunchCardProgram(storeId: string, programId: string, payload: LoyaltyPunchCardProgramPayload) {
  return apiClient<LoyaltyPunchCardProgram>(`/stores/${storeId}/loyalty/punch-card-programs/${programId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function getPunchCardProgram(storeId: string, programId: string) {
  return apiClient<LoyaltyPunchCardProgram>(`/stores/${storeId}/loyalty/punch-card-programs/${programId}`);
}

export function getPunchCardPrograms(storeId: string) {
  return apiClient<LoyaltyPunchCardProgramList>(`/stores/${storeId}/loyalty/punch-card-programs`);
}

export function formatRedemptionMode(mode: PointsRedemptionMode) {
  if (mode === "PRODUCTS") return "Products";
  if (mode === "CASHBACK") return "Cashback";
  return "Both Products + Cashback";
}

export function formatPunchCardRewardType(type: PunchCardRewardType) {
  return type === "PERCENTAGE_DISCOUNT" ? "Percentage Discount" : "Free Product";
}
