import { useState } from "react";
import WalletConnect from "../components/WalletConnect";
import PoolCard from "../components/PoolCard";
import { ethers } from "ethers";

export default function Home() {
  const [user, setUser] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);

  async function handleConnect(addr, prov, sign) {
    setUser(addr);
    if (prov) setProvider(prov);
    if (sign) setSigner(sign);
    if (!prov && window.ethereum) {
      const p = new ethers.providers.Web3Provider(window.ethereum);
      setProvider(p);
      setSigner(p.getSigner());
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <h1>DeFi Staking MVP</h1>
      <WalletConnect onConnect={handleConnect} />
      <div style={{ marginTop: 20 }}>
        <PoolCard provider={provider} signer={signer} userAddress={user} />
      </div>
    </div>
  );
}
