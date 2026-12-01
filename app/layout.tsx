import type { Metadata } from "next";
import { HealthMonitorProvider } from "./context/HealthMonitorContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Organization Health Monitor",
  description:
    "Real-time health checking, monitoring, and automated status logs across all group applications.",
  icons: {
    icon: "/assets/image.png",
    shortcut: "/assets/image.png",
    apple: "/assets/image.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#f4f7fc] text-slate-900">
        <HealthMonitorProvider>{children}</HealthMonitorProvider>
      </body>
    </html>
  );
}
