import fs from 'node:fs';
import path from 'node:path';
import solc from 'solc';

const root = path.resolve(process.cwd());
const contractsDir = path.join(root, 'contracts');
const target = process.env.CONTRACT || 'DigitalFIR.sol';
const sourcePath = path.join(contractsDir, target);
const source = fs.readFileSync(sourcePath, 'utf8');

const input = {
  language: 'Solidity',
  sources: {
    [target]: { content: source }
  },
  settings: {
    evmVersion: 'istanbul',
    optimizer: { enabled: true, runs: 200 },
    outputSelection: {
      '*': { '*': ['abi', 'evm.bytecode.object'] }
    }
  }
};

function findImports(importPath) {
  // Support local imports if needed later
  try {
    const fullPath = path.isAbsolute(importPath)
      ? importPath
      : path.join(contractsDir, importPath);
    return { contents: fs.readFileSync(fullPath, 'utf8') };
  } catch (e) {
    return { error: 'File not found' };
  }
}

const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

if (output.errors) {
  const errors = output.errors.filter(e => e.severity === 'error');
  errors.forEach(e => console.error(e.formattedMessage || e.message));
  if (errors.length) process.exit(1);
}

const contractFile = target;
const contractName = path.basename(contractFile, '.sol');
const compiled = output.contracts[contractFile][contractName];
const buildDir = path.join(root, 'deployments');
if (!fs.existsSync(buildDir)) fs.mkdirSync(buildDir, { recursive: true });
fs.writeFileSync(path.join(buildDir, `${contractName}.abi.json`), JSON.stringify(compiled.abi, null, 2));
fs.writeFileSync(path.join(buildDir, `${contractName}.bin`), compiled.evm.bytecode.object);

console.log('Compiled:', contractName, 'ABI and bytecode saved to deployments/');
