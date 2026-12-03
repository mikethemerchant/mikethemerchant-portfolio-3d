import PrincessApp from "@/components/princess/PrincessApp";

export const metadata = {
  title: "Pony Princess | MikeTheMerchant",
  description: "A gentle pony ride for little ones: drive around the meadow, find the animals, and answer picture questions about animals and colors.",
};

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export default function PrincessPage() {
  return <PrincessApp />;
}
