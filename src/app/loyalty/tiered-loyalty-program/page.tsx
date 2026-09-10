import { FeatureGatePage } from "@/src/components/layout/FeatureGatePage";

export default function TieredLoyaltyProgramPage() {
  return (
    <FeatureGatePage
      activeItem="loyalty"
      capability="loyalty"
      title="Tiered Loyalty Program"
      description="Customers will move through loyalty levels based on spend, points, or visits."
      unavailable="Loyalty is a paid service and is not active for the selected store."
    />
  );
}
