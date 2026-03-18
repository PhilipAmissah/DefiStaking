// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./StakingPool.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title StakingManager - deploy and register pools
contract StakingManager is Ownable {
    address[] public pools;
    event PoolCreated(address pool);

    function createPool(address stakingToken, address rewardToken, uint256 rewardRatePerSec) external onlyOwner returns (address) {
        StakingPool pool = new StakingPool(IERC20(stakingToken), IERC20(rewardToken), rewardRatePerSec);
        pools.push(address(pool));
        emit PoolCreated(address(pool));
        return address(pool);
    }

    function allPools() external view returns (address[] memory) {
        return pools;
    }
}