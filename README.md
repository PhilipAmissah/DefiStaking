# DeFi Staking MVP

A minimal, DeFi staking MVP with time-locked pools, gas-efficient reward accounting (reward-per-share), secure withdrawal logic, Hardhat tests, and a Next.js + ethers.js dashboard.

## Features
- **Reward-per-share** accumulator (`accRewardPerShare`) for O(1) reward accounting.
- **Time-locked deposits** with per-user unlock timestamps.
- **SafeERC20** and **nonReentrant** protections.
- Hardhat tests covering deposit, lock enforcement, and reward accrual.
- Simple Next.js frontend to connect wallet, deposit, and withdraw.

## Quickstart (local)
1. Install root deps:
   ```bash
   npm install
   ```
2. Install frontend deps:
   ```bash
   cd frontend
   npm install
   cd ..
   ```
3. Compile:
   ```bash
   npx hardhat compile
   ```
4. Run tests:
   ```bash
   npx hardhat test
   ```
5. Run a local node and deploy:
   ```bash
   npx hardhat node
   npx hardhat run scripts/deploy.js --network localhost
   ```
6. Start frontend:
   ```bash
   cd frontend
   npm run dev
   ```
   Open http://localhost:3000

## Security notes
- In this MVP `setRewardRate` is public for simplicity. In production restrict admin functions behind a timelock and `onlyOwner`.
- Use `pull` payments for very large reward transfers if needed.
- Run static analysis (Slither), fuzzing, and a professional audit before mainnet deployment.

## License
MIT

## Notes

- The frontend is a minimal starter UI. It currently displays a placeholder pool and includes wallet connect via MetaMask.
- The staking rewards distribution is based on a simplistic reward-per-token formula and is intended for demonstration.
