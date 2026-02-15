"use client";

import { useWallet } from "@/context/WalletContext";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
// Import ABI
import GovernorABI from "../artifacts/contracts/MyGovernor.sol/MyGovernor.json";
import CreateProposal from "@/components/CreateProposal";

// Should be in .env or config
// For local dev, we need to know where it deployed.
// Usually hardhat node outputs address, or we save it.
// Let's assume a fixed address or user inputs it for now, 
// OR we can make a script to update a JSON file in frontend.
// I'll add a simple input for now or hardcode from deploy log if I had it.
// To make it robust, I'll allow inputting address.

const GOVERNOR_ADDRESS_DEFAULT = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9"; // Default Hardhat addr 2? No, random.

export default function Home() {
    const { account, connectWallet, signer } = useWallet();
    const [governorAddress, setGovernorAddress] = useState("");
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Try to load from local storage
        const saved = localStorage.getItem("governorAddress");
        if (saved) setGovernorAddress(saved);
    }, []);

    useEffect(() => {
        if (governorAddress && signer) {
            fetchProposals();
        }
    }, [governorAddress, signer]);

    const handleAddressChange = (val) => {
        const trimmed = val.trim();
        setGovernorAddress(trimmed);
        localStorage.setItem("governorAddress", trimmed);
    };

    const [currentBlock, setCurrentBlock] = useState(0);

    // ... (existing code)

    const fetchProposals = async () => {
        if (!governorAddress) {
            console.log("Fetch: No governor address");
            return;
        }
        if (!signer) {
            console.log("Fetch: No signer");
            return;
        }

        // Sanitize Address
        const cleanAddress = governorAddress.trim();
        if (!ethers.isAddress(cleanAddress)) {
            console.error("Invalid Governor Address:", cleanAddress);
            alert("Invalid Governor Address format. Please check for spaces or typo.");
            return;
        }

        setLoading(true);
        console.log("Fetching proposals from:", cleanAddress);
        try {
            // Get current block number
            const provider = new ethers.BrowserProvider(window.ethereum);
            const blockNum = await provider.getBlockNumber();
            setCurrentBlock(blockNum);

            const gov = new ethers.Contract(cleanAddress, GovernorABI.abi, signer);

            // Fetch from block 0 to ensure we get all past events
            const filter = gov.filters.ProposalCreated();
            const events = await gov.queryFilter(filter, 0);

            console.log("Events found:", events.length);

            const fetched = await Promise.all(events.map(async (e) => {
                try {
                    const pid = e.args[0];
                    const description = e.args[8];

                    const stateEnum = ["Pending", "Active", "Canceled", "Defeated", "Succeeded", "Queued", "Expired", "Executed"];
                    const state = await gov.state(pid);

                    const vType = await gov.proposalVotingType(pid); // 0 or 1

                    return {
                        id: pid.toString(),
                        description,
                        state: stateEnum[Number(state)],
                        type: Number(vType) === 0 ? "Standard" : "Quadratic",
                        endBlock: e.args[7].toString(), // voteEnd
                        startBlock: e.args[6].toString(), // voteStart (snapshot)
                        eta: Number(e.args[6]) + 1 - blockNum // How many blocks left?
                    };
                } catch (innerErr) {
                    console.error("Error processing event:", innerErr);
                    return null;
                }
            }));

            // Filter out nulls and sort
            const validProposals = fetched.filter(p => p !== null);
            validProposals.sort((a, b) => Number(b.id) - Number(a.id));

            setProposals(validProposals);
        } catch (err) {
            console.error("Fetch error details:", err);
            // Ignore ENS errors if they somehow still slip through, but alert others
            if (err.code === 'UNSUPPORTED_OPERATION' && err.operation === 'getEnsAddress') {
                alert("Network Error: The address provided is invalid or the network does not support it.");
            } else {
                alert("Error fetching proposals: " + err.message);
            }
        }
        setLoading(false);
    };

    const castVote = async (proposalId, support, type) => {
        if (!signer) {
            alert("Please connect your wallet first.");
            return;
        }
        if (!governorAddress) {
            alert("Please enter a valid Governor Address.");
            return;
        }
        try {
            const gov = new ethers.Contract(governorAddress, GovernorABI.abi, signer);
            let tx;
            if (type === "Quadratic") {
                // Ask for weight/tokens
                const votes = prompt("Enter number of votes (tokens to commit):");
                if (!votes) return;

                // Need to approve tokens first!
                // For simplicity, we assume token address is known or fetched from Governor
                const tokenAddress = await gov.token();
                // Import ERC20 ABI (minimal)
                const tokenAbi = [
                    "function approve(address spender, uint256 amount) public returns (bool)",
                    "function decimals() view returns (uint8)"
                ];
                const token = new ethers.Contract(tokenAddress, tokenAbi, signer);
                const decimals = await token.decimals();

                // Calculate cost = votes^2. 
                // Wait, previous logic was: Input V, Cost = V^2.
                // Logic in contract: cost = (votes * votes) / 1e18.
                // So if I want "9 votes" (weight 9e18), input 9e18.
                // Cost = 81e18.

                const inputVotes = ethers.parseUnits(votes, decimals);
                const cost = (inputVotes * inputVotes) / (10n ** BigInt(decimals));

                alert(`Approving ${ethers.formatUnits(cost, decimals)} tokens for cost...`);
                // Manual gas limit to prevent estimation errors on localhost
                const approveTx = await token.approve(governorAddress, cost, { gasLimit: 200000 });
                await approveTx.wait();

                const encodedParams = ethers.AbiCoder.defaultAbiCoder().encode(["uint256"], [inputVotes]);
                alert("Submitting vote to network... Please confirm in MetaMask.");
                tx = await gov.castVoteWithReasonAndParams(proposalId, support, "QV Vote", encodedParams);
            } else {
                alert("Submitting vote to network... Please confirm in MetaMask.");
                tx = await gov.castVote(proposalId, support);
            }
            alert("Transaction sent! Waiting for block confirmation...");
            await tx.wait();
            alert("Vote cast and confirmed!");
            fetchProposals();
        } catch (err) {
            console.error(err);
            alert("Error voting: " + err.message);
        }
    };

    return (
        <main className="flex min-h-screen flex-col items-center p-24">
            <div className="z-10 w-full max-w-5xl items-center justify-between font-mono text-sm lg:flex">
                <p className="fixed left-0 top-0 flex w-full justify-center border-b border-gray-300 bg-gradient-to-b from-zinc-200 pb-6 pt-8 backdrop-blur-2xl dark:border-neutral-800 dark:bg-zinc-800/30 dark:from-inherit lg:static lg:w-auto  lg:rounded-xl lg:border lg:bg-gray-200 lg:p-4 lg:dark:bg-zinc-800/30">
                    Decentralized Governance
                </p>
                <div className="fixed bottom-0 left-0 flex h-48 w-full items-end justify-center bg-gradient-to-t from-white via-white dark:from-black dark:via-black lg:static lg:h-auto lg:w-auto lg:bg-none">
                    {account ? (
                        <span data-testid="user-address" className="text-green-500">Connected: {account.slice(0, 6)}...{account.slice(-4)}</span>
                    ) : (
                        <button
                            data-testid="connect-wallet-button"
                            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                            onClick={connectWallet}
                        >
                            Connect Wallet
                        </button>
                    )}
                </div>
            </div>

            <div className="my-8 w-full max-w-5xl">
                <label>Governor Address: </label>
                <input
                    className="text-black p-2 w-full rounded"
                    value={governorAddress}
                    onChange={(e) => handleAddressChange(e.target.value)}
                    placeholder="0x..."
                />
                <button onClick={fetchProposals} className="mt-2 bg-gray-700 p-2 rounded text-white">Load Proposals</button>
            </div>

            <CreateProposal governorAddress={governorAddress} onSuccess={fetchProposals} />

            <div className="grid text-center lg:mb-0 lg:max-w-5xl lg:w-full lg:grid-cols-1 lg:text-left gap-4 mt-8">
                {loading && <p>Loading...</p>}
                {proposals.map((p) => (
                    <div key={p.id} data-testid="proposal-list-item" className="group rounded-lg border border-transparent px-5 py-4 transition-colors hover:border-gray-300 hover:bg-gray-100 hover:dark:border-neutral-700 hover:dark:bg-neutral-800/30">
                        <h2 className="mb-3 text-2xl font-semibold">
                            Proposal {p.id.slice(0, 4)}... <span className="text-sm bg-blue-600 rounded px-2">{p.type}</span>
                        </h2>
                        <p className="m-0 max-w-[30ch] text-sm opacity-50">
                            {p.description}
                        </p>
                        <p><strong>Status:</strong> {p.state}</p>
                        <div className="text-sm text-gray-400 mt-2 p-2 bg-gray-800 rounded">
                            <p>Current Block: {currentBlock}</p>
                            <p>Starts at Block: {Number(p.startBlock) + 1}</p>

                            {p.state === "Pending" && (
                                <p className="text-yellow-500 font-bold mt-1">
                                    Wait {Math.max(0, (Number(p.startBlock) + 1) - currentBlock)} more block(s) to activate.
                                </p>
                            )}
                        </div>
                        {p.state === "Active" && (
                            <div className="mt-4 flex gap-2">
                                <button
                                    data-testid="vote-for-button"
                                    className="bg-green-600 px-4 py-1 rounded"
                                    onClick={() => castVote(p.id, 1, p.type)}
                                >
                                    For
                                </button>
                                <button
                                    data-testid="vote-against-button"
                                    className="bg-red-600 px-4 py-1 rounded"
                                    onClick={() => castVote(p.id, 0, p.type)}
                                >
                                    Against
                                </button>
                                <button
                                    data-testid="vote-abstain-button"
                                    className="bg-gray-600 px-4 py-1 rounded"
                                    onClick={() => castVote(p.id, 2, p.type)}
                                >
                                    Abstain
                                </button>
                            </div>
                        )}
                    </div>
                ))}
                {proposals.length === 0 && !loading && <p>No proposals found or not connected.</p>}
            </div>
        </main>
    );
}
