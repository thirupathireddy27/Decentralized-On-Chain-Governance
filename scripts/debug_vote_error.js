const hre = require("hardhat");

async function main() {
    const userAddress = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"; // Account #0
    const governorAddress = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9"; // Last known Governor

    console.log("--- Debugging State ---");

    // 1. Check ETH Balance
    const bal = await hre.ethers.provider.getBalance(userAddress);
    console.log(`User ETH: ${hre.ethers.formatEther(bal)}`);

    // 2. Check Governor Code
    const govCode = await hre.ethers.provider.getCode(governorAddress);
    if (govCode === "0x") {
        console.error("CRITICAL: Governor has NO CODE. Chain reset confirmed.");
        return;
    } else {
        console.log("Governor Code: OK");
    }

    // 3. Check Token Address & Code
    const Governor = await hre.ethers.getContractFactory("MyGovernor");
    const gov = Governor.attach(governorAddress);

    let tokenAddress;
    try {
        tokenAddress = await gov.token();
        console.log(`Token Address from Governor: ${tokenAddress}`);
    } catch (e) {
        console.error("Failed to call gov.token()", e.message);
        return;
    }

    const tokenCode = await hre.ethers.provider.getCode(tokenAddress);
    if (tokenCode === "0x") {
        console.error("CRITICAL: Token has NO CODE.");
        return;
    } else {
        console.log("Token Code: OK");
    }

    // 4. Check Token Balance
    const Token = await hre.ethers.getContractFactory("GovernanceToken");
    const token = Token.attach(tokenAddress);
    const tokenBal = await token.balanceOf(userAddress);
    console.log(`User Token Balance: ${hre.ethers.formatEther(tokenBal)}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
