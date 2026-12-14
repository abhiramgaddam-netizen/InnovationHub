import "./globals.css";
import Shell from "@/components/Shell";

export const metadata = {
  title: "Tecnics AI Innovation Hub",
  description: "AI news, free tools, free courses and prompts for everyone at Tecnics.",
  robots: { index: false, follow: false }, // internal hub: keep it out of search engines
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
