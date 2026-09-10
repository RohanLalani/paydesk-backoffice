import { FeatureGatePage } from "@/src/components/layout/FeatureGatePage";

export default function VisitBasedProgramPage() {
  return (
    <FeatureGatePage
      activeItem="loyalty"
      capability="loyalty"
      title="Visit-Based Program"
      description="Customers will earn rewards after completing a configured number of store visits."
      unavailable="Loyalty is a paid service and is not active for the selected store."
    />
  );
}
