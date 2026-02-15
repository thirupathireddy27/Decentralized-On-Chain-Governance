const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    // Deploy Governance Token
    const GovernanceToken = await hre.ethers.getContractFactory("GovernanceToken");
    const token = await GovernanceToken.deploy();
    await token.waitForDeployment();
    console.log("GovernanceToken deployed to:", await token.getAddress());

    // Delegate votes to self to enable proposal creation
    await token.delegate(deployer.address);
    console.log("Delegated votes to self");

    // Deploy Governor
    const MyGovernor = await hre.ethers.getContractFactory("MyGovernor");
    const governor = await MyGovernor.deploy(await token.getAddress());
    await governor.waitForDeployment();
    const governorAddress = await governor.getAddress();
    console.log("MyGovernor deployed to:", governorAddress);

    // Write addresses to file
    const fs = require("fs");
    const deploymentData = {
        GovernanceToken: await token.getAddress(),
        MyGovernor: governorAddress
    };
    fs.writeFileSync("deployment_addresses.json", JSON.stringify(deploymentData, null, 2));
    console.log("Addresses saved to deployment_addresses.json");

    // Also log them clearly for the console
    console.log("----------------------------------------------------");
    console.log("GOVERNOR ADDRESS:", governorAddress);
    console.log("----------------------------------------------------");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
