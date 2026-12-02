import DashboardApp from "@/components/dashboard/DashboardApp";

export const metadata = {
  title: "Steel Mill OEE Dashboard | MikeTheMerchant",
  description: "A simulated five-line steel mill: availability, performance and quality, with drill-downs from the plant to each line's stops and defects.",
};

export default function DashboardPage() {
  return <DashboardApp />;
}
