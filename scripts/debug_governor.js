const hre = require("hardhat");

async function main() {
    const governorAddress = "0x9A676e781A523b5d0C0e43731313A708CB607508";
    console.log("Checking Governor at:", governorAddress);

    // 1. Check Code
    const code = await hre.ethers.provider.getCode(governorAddress);
    if (code === "0x") {
        console.error("ERROR: No code at this address! The chain might have restarted.");
        return;
    }
    console.log("Contract code exists.");

    // 2. Fetch Events
    const Governor = await hre.ethers.getContractFactory("MyGovernor");
    const governor = Governor.attach(governorAddress);

    const filter = governor.filters.ProposalCreated();
    // Query from block 0
    const events = await governor.queryFilter(filter, 0);
    console.log("ProposalCreated Events found:", events.length);

    if (events.length > 0) {
        console.log("Latest Proposal ID:", events[events.length - 1].args[0].toString());
    } else {
        console.log("No proposals found on-chain.");
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
