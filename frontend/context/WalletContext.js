"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { ethers } from "ethers";

const WalletContext = createContext();

export function WalletProvider({ children }) {
    const [account, setAccount] = useState(null);
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);

    const connectWallet = async () => {
        if (typeof window.ethereum !== "undefined") {
            try {
                const browserProvider = new ethers.BrowserProvider(window.ethereum);
                const signer = await browserProvider.getSigner();
                const address = await signer.getAddress();

                setProvider(browserProvider);
                setSigner(signer);
                setAccount(address);
            } catch (error) {
                console.error("User rejected request", error);
            }
        } else {
            alert("Please install MetaMask!");
        }
    };

    useEffect(() => {
        // Check if simplified connection logic is needed or auto-connect
        if (typeof window.ethereum !== "undefined") {
            window.ethereum.on('accountsChanged', (accounts) => {
                if (accounts.length > 0) {
                    setAccount(accounts[0]);
                    // Should re-instantiate signer
                    connectWallet();
                } else {
                    setAccount(null);
                    setSigner(null);
                }
            });
        }
    }, []);

    return (
        <WalletContext.Provider value={{ account, provider, signer, connectWallet }}>
            {children}
        </WalletContext.Provider>
    );
}

export const useWallet = () => useContext(WalletContext);
