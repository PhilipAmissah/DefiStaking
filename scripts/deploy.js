const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with", deployer.address);

  const RewardToken = await hre.ethers.getContractFactory("RewardToken");
  const stake = await RewardToken.deploy("Stake Token", "STK");
  await stake.deployed();
  const reward = await RewardToken.deploy("Reward Token", "RWD");
  await reward.deployed();

  // mint some rewards to deployer for distribution in tests/demo
  await reward.mint(deployer.address, hre.ethers.utils.parseEther("1000000"));

  const StakingPool = await hre.ethers.getContractFactory("StakingPool");
  // rewardRatePerSec = 1 RWD per second (scaled by token decimals)
  const pool = await StakingPool.deploy(stake.address, reward.address, hre.ethers.utils.parseEther("1"));
  await pool.deployed();

  console.log("Stake token:", stake.address);
  console.log("Reward token:", reward.address);
  console.log("Pool:", pool.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
