import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: new URL("https://go-backend-academy-three.vercel.app"),
  title: "Go Backend Academy",
  description:
    "Learn Go backend engineering through practical lessons, visual simulations and a Bank Account project.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
