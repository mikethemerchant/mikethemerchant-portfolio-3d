import BoltRushApp from "@/components/boltrush/BoltRushApp";

export const metadata = {
  title: "Bolt Rush | MikeTheMerchant",
  description: "A maze chase on the factory floor: drive the AGV, collect every bolt, and dodge the rogue drones. Grab a power cell to turn the tables.",
};

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export default function BoltRushPage() {
  return <BoltRushApp />;
}
