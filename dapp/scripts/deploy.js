import fs from 'node:fs';
import path from 'node:path';
import Web3 from 'web3';

function getFlag(name, def) {
  // supports: --name=value or --name value
  const idx = process.argv.findIndex(a => a === `--${name}` || a.startsWith(`--${name}=`));
  if (idx === -1) return def;
  const arg = process.argv[idx];
  if (arg.includes('=')) return arg.split('=')[1];
  return process.argv[idx + 1] || def;
}

const RPC = getFlag('rpc', process.env.RPC || 'http://localhost:8545');
const web3 = new Web3(RPC);

async function main() {
  const contractName = process.env.CONTRACT ? path.basename(process.env.CONTRACT, '.sol') : 'DigitalFIR';
  const deploymentsDir = path.resolve('deployments');
  const abi = JSON.parse(fs.readFileSync(path.join(deploymentsDir, `${contractName}.abi.json`), 'utf8'));
  const bytecode = '0x' + fs.readFileSync(path.join(deploymentsDir, `${contractName}.bin`), 'utf8');

  const accounts = await web3.eth.getAccounts();
  if (!accounts.length) throw new Error('No accounts returned from node. Ensure the node has an unlocked account.');
  let from = process.env.FROM;
  if (!from) {
    try {
      const cb = await web3.eth.getCoinbase();
      if (cb) from = cb;
    } catch {}
  }
  if (!from) from = accounts[0];

  console.log('Using RPC:', RPC);
  console.log('Deploying from:', from);

  // On Quorum, gasPrice is typically 0
  const gasPrice = '0';

  // Try to unlock the account (node allows insecure unlock in this setup)
  const PASSWORD = process.env.PASSWORD || 'password';
  if (web3.eth.personal && typeof web3.eth.personal.unlockAccount === 'function') {
    try {
      const unlocked = await web3.eth.personal.unlockAccount(from, PASSWORD, 0);
      if (unlocked) console.log('Account unlocked via personal API');
    } catch (e) {
      // ignore if already unlocked or personal not enabled
    }
  }

  const contract = new web3.eth.Contract(abi);
  const deployTx = contract.deploy({ data: bytecode, arguments: [] });
  const gas = await deployTx.estimateGas({ from }).catch(() => 3_000_000);

  const instance = await deployTx
    .send({ from, gas, gasPrice })
    .on('transactionHash', (hash) => console.log('tx:', hash))
    .on('receipt', (rcpt) => console.log('receipt status:', rcpt.status))
    .on('error', (err) => { throw err; });

  console.log('Deployed at:', instance.options?.address);

  // Persist address per RPC for convenience
  const addrBookPath = path.join(deploymentsDir, 'addresses.json');
  let addrBook = {};
  try {
    if (fs.existsSync(addrBookPath)) {
      addrBook = JSON.parse(fs.readFileSync(addrBookPath, 'utf8'));
    }
  } catch {}
  addrBook[RPC] = instance.options?.address;
  try { fs.writeFileSync(addrBookPath, JSON.stringify(addrBook, null, 2)); } catch {}

  // Smoke test based on contract
  if (contractName === 'DigitalFIR') {
    const txGas = await instance.methods.fileFIR('Alice', 'Stolen bike').estimateGas({ from }).catch(() => 200000);
    await instance.methods.fileFIR('Alice', 'Stolen bike').send({ from, gas: txGas, gasPrice });
    const fir = await instance.methods.getFIR(1).call();
    console.log('FIR #1:', fir);
  } else if (instance.methods.set && instance.methods.get) {
    const setGas = await instance.methods.set(42).estimateGas({ from }).catch(() => 100000);
    await instance.methods.set(42).send({ from, gas: setGas, gasPrice });
    const value = await instance.methods.get().call();
    console.log('Stored value:', value);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
