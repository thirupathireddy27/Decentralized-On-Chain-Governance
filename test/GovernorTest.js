const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("Governance System", function () {
    let GovernanceToken, MyGovernor;
    let token, governor;
    let owner, addr1, addr2, addr3;

    beforeEach(async function () {
        [owner, addr1, addr2, addr3] = await ethers.getSigners();

        GovernanceToken = await ethers.getContractFactory("GovernanceToken");
        token = await GovernanceToken.deploy();
        await token.waitForDeployment();

        MyGovernor = await ethers.getContractFactory("MyGovernor");
        governor = await MyGovernor.deploy(await token.getAddress());
        await governor.waitForDeployment();

        // Distribute tokens and delegate
        await token.transfer(addr1.address, ethers.parseEther("1000"));
        await token.transfer(addr2.address, ethers.parseEther("1000"));

        // Delegate to themselves
        await token.connect(owner).delegate(owner.address);
        await token.connect(addr1).delegate(addr1.address);
        await token.connect(addr2).delegate(addr2.address);
    });

    it("Should allow proposal creation with standard voting", async function () {
        const proposalThreshold = ethers.parseEther("100");
        // Check balance
        expect(await token.balanceOf(owner.address)).to.be.gte(proposalThreshold);

        const tx = await governor["propose(address[],uint256[],bytes[],string,uint8)"](
            [ethers.ZeroAddress],
            [0],
            ["0x"],
            "Proposal #1: Standard",
            0 // VotingType.Standard
        );
        const receipt = await tx.wait();
    });

    it("Should enforce proposal threshold", async function () {
        // addr3 has 0 tokens
        await expect(
            governor.connect(addr3)["propose(address[],uint256[],bytes[],string,uint8)"](
                [ethers.ZeroAddress], [0], ["0x"], "Proposal #2", 0
            )
        ).to.be.reverted;
    });

    describe("Quadratic Voting", function () {
        it("Should calculate cost correctly and transfer tokens", async function () {
            // Create QV proposal
            const tx = await governor["propose(address[],uint256[],bytes[],string,uint8)"](
                [ethers.ZeroAddress], [0], ["0x"], "Proposal QV", 1 // VotingType.Quadratic
            );
            const receipt = await tx.wait();

            // Find proposalId
            const events = await governor.queryFilter("ProposalCreated");
            const proposalId = events[events.length - 1].args[0];

            // Fast forward to active state
            // Fast forward to active state
            await time.increase(3600); // Advance time by 1 hour

            // Addr1 votes. Wants 9 votes (weight 9e18). 
            // Logic: Input 9e18. Cost = (9e18)^2 / 1e18 = 81e18.

            const inputVotes = ethers.parseEther("9");
            const expectedCost = ethers.parseEther("81");

            await token.connect(addr1).approve(await governor.getAddress(), expectedCost);

            const encodedParams = ethers.AbiCoder.defaultAbiCoder().encode(["uint256"], [inputVotes]);

            await governor.connect(addr1).castVoteWithReasonAndParams(
                proposalId, 1, "QV Vote", encodedParams
            );

            expect(await token.balanceOf(addr1.address)).to.equal(ethers.parseEther("1000") - expectedCost);
        });
    });
});
