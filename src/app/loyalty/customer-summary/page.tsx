import { FeatureGatePage } from "@/src/components/layout/FeatureGatePage";

export default function CustomerSummaryPage() {
  return (
    <FeatureGatePage
      activeItem="loyalty"
      capability="loyalty"
      title="Customer Summary"
      description="Stores will be able to review loyalty customer participation and account details."
      unavailable="Loyalty is a paid service and is not active for the selected store."
    />
  );
}
