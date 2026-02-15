# Decentralized On-Chain Governance

A full-stack DApp demonstrating on-chain governance using OpenZeppelin's Governor, ERC20Votes, and Next.js.

## Features
-   **ERC-20 Governance Token**: Supports delegation and voting power snapshots.
-   **Governor Contract**: Configurable voting delay, period, and proposal threshold.
-   **Voting Mechanisms**: Standard (1T1V) and Quadratic Voting (Weighted).
-   **Frontend Dashboard**: Real-time proposal tracking, voting interface, and wallet connection.

## Prerequisites
-   Docker & Docker Compose
-   Node.js & NPM (for local dev without Docker)
-   MetaMask Wallet

## Quick Start (Docker)
Run the entire stack with a single command:
```bash
docker-compose up --build
```
-   **Frontend**: http://localhost:3000
-   **Hardhat Node**: http://localhost:8545

## Project Structure
-   `/contracts`: Solidity smart contracts (MyGovernor.sol, GovernanceToken.sol).
-   `/frontend`: Next.js application.
-   `/scripts`: Deployment scripts.
-   `/test`: Hardhat tests.

## Configuration
See `.env.example` for required environment variables.

## Testing
To run smart contract tests:
```bash
npx hardhat test
```
