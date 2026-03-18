import { useEffect, useState } from "react";
import { getPoolContract } from "../lib/contract";
import { ethers } from "ethers";

export default function PoolCard({ provider, signer, userAddress }) {
  const [pending, setPending] = useState("0");
  const [staked, setStaked] = useState("0");
  const [unlockAt, setUnlockAt] = useState(0);

  useEffect(() => {
    if (!provider || !userAddress) return;
    const contract = getPoolContract(provider);
    async function fetch() {
      const p = await contract.pendingReward(userAddress);
      setPending(ethers.utils.formatEther(p));
      const u = await contract.users(userAddress);
      setStaked(ethers.utils.formatEther(u.amount));
      setUnlockAt(u.unlockAt.toNumber());
    }
    fetch();
    const id = setInterval(fetch, 5000);
    return () => clearInterval(id);
  }, [provider, userAddress]);

  async function deposit() {
    const amount = prompt("Amount to deposit (STK)");
    const lock = prompt("Lock seconds (e.g., 30)");
    if (!amount || !lock) return;
    const contract = getPoolContract(signer);
    const tx = await contract.deposit(ethers.utils.parseEther(amount), parseInt(lock));
    await tx.wait();
    alert("Deposit tx mined");
  }

  async function withdraw() {
    const amount = prompt("Amount to withdraw (STK)");
    if (!amount) return;
    const contract = getPoolContract(signer);
    const tx = await contract.withdraw(ethers.utils.parseEther(amount));
    await tx.wait();
    alert("Withdraw tx mined");
  }

  return (
    <div style={{ border: "1px solid #ddd", padding: 16, borderRadius: 8 }}>
      <h3>Pool</h3>
      <div><strong>Staked:</strong> {staked}</div>
      <div><strong>Pending Rewards:</strong> {pending}</div>
      <div><strong>Unlock At:</strong> {unlockAt ? new Date(unlockAt * 1000).toLocaleString() : "—"}</div>
      <div style={{ marginTop: 12 }}>
        <button onClick={deposit}>Deposit</button>
        <button onClick={withdraw} style={{ marginLeft: 8 }}>Withdraw</button>
      </div>
    </div>
  );
}
