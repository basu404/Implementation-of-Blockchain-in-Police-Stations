# Quorum DApp: SimpleStorage / DigitalFIR

This is a minimal example to compile and deploy a Solidity contract to your local Quorum network.

## Prereqs
- Node.js 18+
- Your Quorum Docker network running (node1 at http://localhost:8545)

## Install
```powershell
cd c:\police-blockchain\dapp
npm install
```

## Compile (defaults to DigitalFIR)
```powershell
$env:CONTRACT="DigitalFIR.sol"; npm run compile
```

## Deploy (node1, defaults to DigitalFIR)
```powershell
$env:CONTRACT="DigitalFIR.sol"; npm run deploy
```

## Deploy to node2 or node3
```powershell
npm run deploy:node2
npm run deploy:node3
```

The script will:
- Deploy `DigitalFIR` with gasPrice=0 (suitable for Quorum) by default
- Or deploy `SimpleStorage` when CONTRACT=SimpleStorage.sol
- For DigitalFIR: file an FIR and read it back
- For SimpleStorage: set(42) then get()

If you get `No accounts returned from node`, ensure the node has an unlocked account (our compose unlocks one per node) and that RPC is reachable.
