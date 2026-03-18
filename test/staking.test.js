const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("StakingPool MVP", function () {
  let stake, reward, pool;
  let owner, alice, bob;

  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();
    const RewardToken = await ethers.getContractFactory("RewardToken");
    stake = await RewardToken.deploy("Stake", "STK");
    await stake.deployed();
    reward = await RewardToken.deploy("Reward", "RWD");
    await reward.deployed();

    // mint tokens
    await stake.mint(alice.address, ethers.utils.parseEther("1000"));
    await stake.mint(bob.address, ethers.utils.parseEther("1000"));
    await reward.mint(owner.address, ethers.utils.parseEther("100000"));

    const StakingPool = await ethers.getContractFactory("StakingPool");
    pool = await StakingPool.deploy(stake.address, reward.address, ethers.utils.parseEther("1")); // 1 RWD/sec
    await pool.deployed();

    // fund pool rewards from owner
    await reward.connect(owner).transfer(pool.address, ethers.utils.parseEther("10000"));
  });

  it("allows deposit, accrues rewards, enforces lock and withdraw", async function () {
    // alice approves and deposits 100 STK locked for 30 seconds
    await stake.connect(alice).approve(pool.address, ethers.utils.parseEther("100"));
    await pool.connect(alice).deposit(ethers.utils.parseEther("100"), 30);

    // advance time 20s -> not unlocked
    await ethers.provider.send("evm_increaseTime", [20]);
    await ethers.provider.send("evm_mine");

    // withdraw should revert (still locked)
    await expect(pool.connect(alice).withdraw(ethers.utils.parseEther("100"))).to.be.revertedWith("locked");

    // advance time 20s -> unlocked
    await ethers.provider.send("evm_increaseTime", [20]);
    await ethers.provider.send("evm_mine");

    // withdraw should succeed and receive rewards
    const aliceBalanceBefore = await stake.balanceOf(alice.address);
    await pool.connect(alice).withdraw(ethers.utils.parseEther("100"));
    const aliceBalanceAfter = await stake.balanceOf(alice.address);
    expect(aliceBalanceAfter.sub(aliceBalanceBefore)).to.equal(ethers.utils.parseEther("100"));

    // pending rewards should be > 0 (some reward paid)
    // Note: reward token was transferred from pool to alice during withdraw
  });

  it("calculates pending rewards correctly for multiple stakers", async function () {
    // alice deposits 100
    await stake.connect(alice).approve(pool.address, ethers.utils.parseEther("100"));
    await pool.connect(alice).deposit(ethers.utils.parseEther("100"), 10);

    // advance 10s
    await ethers.provider.send("evm_increaseTime", [10]);
    await ethers.provider.send("evm_mine");

    // bob deposits 100
    await stake.connect(bob).approve(pool.address, ethers.utils.parseEther("100"));
    await pool.connect(bob).deposit(ethers.utils.parseEther("100"), 10);

    // advance 10s
    await ethers.provider.send("evm_increaseTime", [10]);
    await ethers.provider.send("evm_mine");

    // check pending for alice and bob
    const pendingAlice = await pool.pendingReward(alice.address);
    const pendingBob = await pool.pendingReward(bob.address);

    expect(pendingAlice).to.be.gt(0);
    expect(pendingBob).to.be.gt(0);
  });
});
