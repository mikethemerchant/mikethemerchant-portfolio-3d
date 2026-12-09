import { Barlow_Condensed, Inter, Montserrat } from "next/font/google";
import "./globals.css";

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-barlow",
});
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-montserrat",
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
    <html lang="en" className={`${barlow.variable} ${montserrat.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
