// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/// @title StakingPool - time-locked staking with reward-per-share accounting
/// @notice Gas-efficient reward accrual using accRewardPerShare (scaled by 1e18)
contract StakingPool is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardToken;

    // Accumulated reward per share, scaled by 1e18
    uint256 public accRewardPerShare;
    uint256 public lastRewardTime;
    uint256 public rewardRatePerSec; // reward tokens emitted per second

    uint256 public totalStaked;

    struct User {
        uint256 amount;      // staked amount
        uint256 rewardDebt;  // reward debt for accRewardPerShare accounting
        uint256 unlockAt;    // timestamp when user can withdraw
    }

    mapping(address => User) public users;

    event Deposit(address indexed user, uint256 amount, uint256 lockSeconds);
    event Withdraw(address indexed user, uint256 amount);
    event RewardPaid(address indexed user, uint256 amount);
    event RewardRateUpdated(uint256 newRate);

    constructor(IERC20 _stakingToken, IERC20 _rewardToken, uint256 _rewardRatePerSec) {
        stakingToken = _stakingToken;
        rewardToken = _rewardToken;
        rewardRatePerSec = _rewardRatePerSec;
        lastRewardTime = block.timestamp;
    }

    /// @notice Update reward variables for the pool
    function updatePool() public {
        if (block.timestamp <= lastRewardTime) return;
        if (totalStaked == 0) {
            lastRewardTime = block.timestamp;
            return;
        }
        uint256 dt = block.timestamp - lastRewardTime;
        uint256 reward = dt * rewardRatePerSec;
        accRewardPerShare += (reward * 1e18) / totalStaked;
        lastRewardTime = block.timestamp;
    }

    /// @notice Deposit tokens and set a lock duration (seconds)
    function deposit(uint256 amount, uint256 lockSeconds) external nonReentrant {
        require(amount > 0, "zero amount");
        updatePool();
        User storage u = users[msg.sender];

        // pay pending rewards
        if (u.amount > 0) {
            uint256 pending = (u.amount * accRewardPerShare) / 1e18 - u.rewardDebt;
            if (pending > 0) {
                rewardToken.safeTransfer(msg.sender, pending);
                emit RewardPaid(msg.sender, pending);
            }
        }

        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        u.amount += amount;
        // extend unlock if new lock is longer than current remaining
        uint256 newUnlock = block.timestamp + lockSeconds;
        if (newUnlock > u.unlockAt) {
            u.unlockAt = newUnlock;
        }
        totalStaked += amount;
        u.rewardDebt = (u.amount * accRewardPerShare) / 1e18;

        emit Deposit(msg.sender, amount, lockSeconds);
    }

    /// @notice Withdraw staked tokens (only after unlock)
    function withdraw(uint256 amount) external nonReentrant {
        User storage u = users[msg.sender];
        require(amount > 0, "zero amount");
        require(u.amount >= amount, "insufficient");
        require(block.timestamp >= u.unlockAt, "locked");

        updatePool();

        uint256 pending = (u.amount * accRewardPerShare) / 1e18 - u.rewardDebt;
        if (pending > 0) {
            rewardToken.safeTransfer(msg.sender, pending);
            emit RewardPaid(msg.sender, pending);
        }

        u.amount -= amount;
        totalStaked -= amount;
        u.rewardDebt = (u.amount * accRewardPerShare) / 1e18;

        stakingToken.safeTransfer(msg.sender, amount);
        emit Withdraw(msg.sender, amount);
    }

    /// @notice Emergency withdraw without rewards (resets rewardDebt)
    function emergencyWithdraw() external nonReentrant {
        User storage u = users[msg.sender];
        uint256 amount = u.amount;
        require(amount > 0, "zero");
        u.amount = 0;
        u.rewardDebt = 0;
        u.unlockAt = 0;
        totalStaked -= amount;
        stakingToken.safeTransfer(msg.sender, amount);
        emit Withdraw(msg.sender, amount);
    }

    /// @notice View pending rewards for a user
    function pendingReward(address user) external view returns (uint256) {
        User storage u = users[user];
        uint256 _acc = accRewardPerShare;
        if (block.timestamp > lastRewardTime && totalStaked != 0) {
            uint256 dt = block.timestamp - lastRewardTime;
            uint256 reward = dt * rewardRatePerSec;
            _acc += (reward * 1e18) / totalStaked;
        }
        return (u.amount * _acc) / 1e18 - u.rewardDebt;
    }

    /// @notice Admin function to update reward rate
    function setRewardRate(uint256 newRate) external {
        // In MVP this is public; in production restrict to timelocked owner
        updatePool();
        rewardRatePerSec = newRate;
        emit RewardRateUpdated(newRate);
    }
}