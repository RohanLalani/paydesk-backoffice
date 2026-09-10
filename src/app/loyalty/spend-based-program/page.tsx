import { FeatureGatePage } from "@/src/components/layout/FeatureGatePage";

export default function SpendBasedProgramPage() {
  return (
    <FeatureGatePage
      activeItem="loyalty"
      capability="loyalty"
      title="Spend-Based Program"
      description="Customers will earn rewards after spending a configured dollar amount."
      unavailable="Loyalty is a paid service and is not active for the selected store."
    />
  );
}
