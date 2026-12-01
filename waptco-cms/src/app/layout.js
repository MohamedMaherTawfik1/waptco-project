import { Inter, IBM_Plex_Sans_Arabic } from "next/font/google";
import "bootstrap/dist/css/bootstrap.min.css";
import "@/app/styles/lib/all.min.css";
import "@/app/styles/icons.scss";
import "./globals.scss";
import "@/app/styles/prototype-theme.scss";
import BootstrapClient from "@/components/BootstrapClient";
import DeferredHeavyStyles from "@/components/DeferredHeavyStyles";
import { Toaster } from "react-hot-toast";
import { publicPath } from "@/utils/publicPath";
import ReactQueryProvider from "@/providers/ReactQueryProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import LocaleBootstrap from "@/components/LocaleBootstrap";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

export const metadata = {
  title: "WAPTCO CMS — Control Panel",
  description: "WAPTCO Administration Dashboard",
  icons: {
    icon: publicPath("/icon.png"),
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${ibmArabic.variable}`} suppressHydrationWarning={true}>
        <BootstrapClient />
        <DeferredHeavyStyles />
        <LocaleBootstrap />
        <Toaster position="top-center" reverseOrder={false} />
        <ReactQueryProvider>
          <AuthProvider>{children}</AuthProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
