import { Barlow_Condensed, Chakra_Petch, Inter } from "next/font/google";
import "./globals.css";

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-barlow",
});
const chakra = Chakra_Petch({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-chakra",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "Mike Bender | Manufacturing Systems Architect",
  description:
    "Mike Bender connects ERP, MES and the plant floor through a Unified Namespace. Case studies, builds and lessons, in the open.",
  metadataBase: new URL("https://mikethemerchant.com"),
  icons: { icon: "/logo.svg" },
  openGraph: {
    title: "Mike Bender | Manufacturing Systems Architect",
    description: "Plant floor to top floor: ERP, MES and UNS integration.",
    url: "https://mikethemerchant.com",
    siteName: "MikeTheMerchant",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${barlow.variable} ${chakra.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
