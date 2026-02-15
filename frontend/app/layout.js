import { Inter } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/context/WalletContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
    title: "Partnr Governance",
    description: "Decentralized On-Chain Governance Platform",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <WalletProvider>
                    {children}
                </WalletProvider>
            </body>
        </html>
    );
}
