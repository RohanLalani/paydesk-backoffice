import { BackOfficePlaceholderPage } from "@/src/components/layout/BackOfficePlaceholderPage";

export default function ReportsPage() {
  return (
    <BackOfficePlaceholderPage
      activeItem="analytics"
      title="Reports"
      description="Reports are not available yet."
      actionHref="/dashboard"
      actionLabel="Back to dashboard"
    />
  );
}
