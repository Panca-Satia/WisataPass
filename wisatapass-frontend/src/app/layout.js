import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata = {
  title: "WisataPass - Platform Tiket Wisata Indonesia",
  description: "Beli tiket destinasi wisata Indonesia dengan mudah. Time-slot quota, Dynamic QR, dan pembayaran QRIS.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={geist.className} style={{ backgroundColor: "#0f172a", minHeight: "100vh" }}>
        {children}
      </body>
    </html>
  );
}
