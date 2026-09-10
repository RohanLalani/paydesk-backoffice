import { Gift } from "lucide-react";
import type { SecondaryNavigationItem } from "@/src/features/navigation/primaryNavigation";

export const loyaltyNavigation: SecondaryNavigationItem[] = [
  {
    id: "loyalty-summary",
    label: "Loyalty Summary",
    href: "/loyalty/summary",
    icon: Gift,
    description: "Review loyalty tools and rewards for this store.",
    exact: true,
  },
];
