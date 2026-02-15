const hre = require("hardhat");

async function main() {
    // Standard Hardhat Account #0
    const userAddress = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
    // The NEW Governor address
    const governorAddress = "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853";

    console.log(`Checking voting power for: ${userAddress}`);
    console.log(`Governor: ${governorAddress}`);

    const Governor = await hre.ethers.getContractFactory("MyGovernor");
    const governor = Governor.attach(governorAddress);

    // 1. Get Token Address
    const tokenAddress = await governor.token();
    console.log(`Governance Token: ${tokenAddress}`);

    const Token = await hre.ethers.getContractFactory("GovernanceToken");
    const token = Token.attach(tokenAddress);

    // 2. Check Voting Power
    const votes = await token.getVotes(userAddress);
    console.log(`Current Voting Power: ${hre.ethers.formatEther(votes)}`);

    // 3. Check Proposal Threshold
    const threshold = await governor.proposalThreshold();
    console.log(`Proposal Threshold: ${threshold.toString()}`);

    if (votes < threshold) {
        console.error("ERROR: Insufficient votes to create proposal!");
        console.log("Attempting to self-delegate...");

        // Impersonate if running on local node to fix it? 
        // Or just report. Let's just report first.
    } else {
        console.log("SUCCESS: User has enough votes.");
    }

    // 4. Check Balance
    const balance = await token.balanceOf(userAddress);
    console.log(`Token Balance: ${hre.ethers.formatEther(balance)}`);

    // 5. Check Delegates
    const dele = await token.delegates(userAddress);
    console.log(`Delegating to: ${dele}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
