import { FeatureGatePage } from "@/src/components/layout/FeatureGatePage";

export default function ItemBasedProgramPage() {
  return (
    <FeatureGatePage
      activeItem="loyalty"
      capability="loyalty"
      title="Item-Based Program"
      description="Stores will be able to create rewards tied to specific products or product groups."
      unavailable="Loyalty is a paid service and is not active for the selected store."
    />
  );
}
