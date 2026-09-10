import { FeatureGatePage } from "@/src/components/layout/FeatureGatePage";

export default function PointsProgramPage() {
  return (
    <FeatureGatePage
      activeItem="loyalty"
      capability="loyalty"
      title="Points Program"
      description="Customers will earn points from purchases and redeem those points for rewards."
      unavailable="Loyalty is a paid service and is not active for the selected store."
    />
  );
}
