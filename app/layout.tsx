import type { Metadata } from "next";
import { Prompt, Sarabun } from "next/font/google";
import "./globals.css";

// Display face for the transit-map masthead, buttons, and station labels —
// bold geometric rounded, very Bangkok-transit-signage. Body face for longer
// Thai copy (method page) — readable, not the generic Inter/Anuphan look.
const prompt = Prompt({
  subsets: ["thai", "latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "เพลงจากเส้นทางของคุณ",
  description: "เลือกสาย/สถานีรถไฟฟ้ากรุงเทพ แล้วฟังเป็นเมโลดี้ — ไร้ประโยชน์โดยตั้งใจ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${prompt.variable} ${sarabun.variable}`}>
      <head>
        <script
          defer
          src="https://umami-host-peerapongsms-projects.vercel.app/script.js"
          data-website-id="3f09453d-0b39-443e-8845-5e65611cc58a"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
