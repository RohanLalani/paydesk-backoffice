import { FeatureGatePage } from "@/src/components/layout/FeatureGatePage";

export default function PunchCardProgramPage() {
  return (
    <FeatureGatePage
      activeItem="loyalty"
      capability="loyalty"
      title="Punch Card Program"
      description="Stores will be able to configure buy-count rewards, such as buy 9 coffees and get the 10th free."
      unavailable="Loyalty is a paid service and is not active for the selected store."
    />
  );
}
