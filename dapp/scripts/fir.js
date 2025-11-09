import fs from 'node:fs';
import path from 'node:path';
import Web3 from 'web3';

function getFlag(name, def) {
  const idx = process.argv.findIndex(a => a === `--${name}` || a.startsWith(`--${name}=`));
  if (idx === -1) return def;
  const arg = process.argv[idx];
  if (arg.includes('=')) return arg.split('=')[1];
  return process.argv[idx + 1] || def;
}

const RPC = getFlag('rpc', process.env.RPC || 'http://localhost:8545');
const CONTRACT = process.env.CONTRACT_NAME || 'DigitalFIR';
const ADDRESS = getFlag('address', process.env.ADDRESS);

const deploymentsDir = path.resolve('deployments');
const addrBookPath = path.join(deploymentsDir, 'addresses.json');

async function main() {
  const web3 = new Web3(RPC);
  const abi = JSON.parse(fs.readFileSync(path.join(deploymentsDir, `${CONTRACT}.abi.json`), 'utf8'));

  let address = ADDRESS;
  if (!address && fs.existsSync(addrBookPath)) {
    const book = JSON.parse(fs.readFileSync(addrBookPath, 'utf8'));
    address = book[RPC];
  }
  if (!address) throw new Error('No contract address. Pass ADDRESS env or deploy first so it is stored.');

  const contract = new web3.eth.Contract(abi, address);
  const accounts = await web3.eth.getAccounts();
  if (!accounts.length) throw new Error('No accounts available on node');
  const from = process.env.FROM || (await web3.eth.getCoinbase()).toString() || accounts[0];

  const args = process.argv.slice(2);
  const nonFlags = args.filter(a => !a.startsWith('--'));
  const cmd = nonFlags[0];

  if (cmd === 'file') {
    const name = nonFlags[1] || 'Alice';
    const details = nonFlags[2] || 'Test FIR';
    const PASSWORD = process.env.PASSWORD || 'password';
    if (web3.eth.personal && typeof web3.eth.personal.unlockAccount === 'function') {
      try { await web3.eth.personal.unlockAccount(from, PASSWORD, 0); } catch {}
    }
    const gas = await contract.methods.fileFIR(name, details).estimateGas({ from }).catch(() => 200000);
    const receipt = await contract.methods.fileFIR(name, details).send({ from, gas, gasPrice: '0' });
    console.log('Filed FIR tx:', receipt.transactionHash);
  } else if (cmd === 'get') {
    const id = Number(nonFlags[1] || '1');
    const fir = await contract.methods.getFIR(id).call();
    console.log(`FIR #${id}:`, fir);
  } else if (cmd === 'count') {
    const count = await contract.methods.firCount().call();
    console.log('firCount:', count);
  } else {
    console.log('Usage: node scripts/fir.js <file|get|count> [args...]\n' +
                '  file <name> <details>    File a new FIR\n' +
                '  get <id>                 Get an FIR by id\n' +
                '  count                    Get total FIR count');
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
