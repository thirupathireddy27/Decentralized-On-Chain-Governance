"use client";

import { useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { ethers } from "ethers";
import GovernorABI from "../artifacts/contracts/MyGovernor.sol/MyGovernor.json";

export default function CreateProposal({ governorAddress, onSuccess }) {
    const { signer } = useWallet();
    const [description, setDescription] = useState("");
    const [votingType, setVotingType] = useState(0); // 0 = Standard, 1 = Quadratic

    const createProposal = async () => {
        if (!signer) {
            alert("Please connect your wallet first.");
            return;
        }
        // Sanitize Governor Address
        const cleanGovernorAddress = governorAddress ? governorAddress.trim() : "";

        if (!cleanGovernorAddress || !ethers.isAddress(cleanGovernorAddress)) {
            alert("Invalid Governor Address details. Please check your input.");
            return;
        }

        try {
            console.log("Creating proposal with:", {
                governor: cleanGovernorAddress,
                type: votingType,
                description
            });

            const gov = new ethers.Contract(cleanGovernorAddress, GovernorABI.abi, signer);

            // Hardcode zero address to ensure it's a valid string
            const zeroAddr = "0x0000000000000000000000000000000000000000";

            // Log exact args
            const args = [
                [zeroAddr],
                [0],
                ["0x"],
                description,
                Number(votingType)
            ];
            console.log("Propose Args:", args);
            console.log("Signer:", await signer.getAddress());

            alert("Submitting to network... Please confirm in MetaMask.");

            const tx = await gov["propose(address[],uint256[],bytes[],string,uint8)"](
                ...args
            );
            alert("Transaction sent! Waiting for block confirmation...");
            await tx.wait();
            alert("Proposal created!");
            if (onSuccess) onSuccess();
        } catch (err) {
            console.error("Create Proposal Error:", err);
            alert("Error creating proposal: " + err.message);
        }
    };

    return (
        <div className="mt-8 border p-4 rounded bg-gray-50 dark:bg-zinc-800">
            <h3 className="text-xl font-bold mb-4">Create Proposal</h3>
            <textarea
                className="w-full p-2 rounded text-black mb-4"
                placeholder="Proposal Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
            />
            <div className="mb-4">
                <label className="mr-4">Voting Type:</label>
                <select
                    value={votingType}
                    onChange={(e) => setVotingType(Number(e.target.value))}
                    className="p-2 rounded text-black"
                >
                    <option value={0}>Standard (1T1V)</option>
                    <option value={1}>Quadratic</option>
                </select>
            </div>
            <button
                onClick={createProposal}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded"
            >
                Submit Proposal
            </button>
        </div>
    );
}
