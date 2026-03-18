import StakingPoolABI from '../../artifacts/contracts/StakingPool.sol/StakingPool.json';

export const POOL_ABI = StakingPoolABI.abi;

// Replace with deployed address after running deploy script
export const POOL_ADDRESS = process.env.NEXT_PUBLIC_POOL_ADDRESS || "0x0000000000000000000000000000000000000000";

export function getPoolContract(providerOrSigner) {
  return new (require('ethers').Contract)(POOL_ADDRESS, POOL_ABI, providerOrSigner);
}
