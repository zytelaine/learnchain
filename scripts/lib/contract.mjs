import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { Contract, ContractFactory } from "ethers";
import { DEMO_DIR, projectRoot } from "./hardhat-node.mjs";

const ARTIFACT_PATH = resolve(projectRoot, "artifacts/contracts/LearningPoints.sol/LearningPoints.json");
const DEPLOYMENT_PATH = resolve(DEMO_DIR, "deployment.json");

export async function loadArtifact() {
  try {
    return JSON.parse(await readFile(ARTIFACT_PATH, "utf8"));
  } catch {
    throw new Error("未找到合约编译产物，请先执行 npm run build（或 npm run demo / npm run web）。");
  }
}

export async function deployNew(provider, signer) {
  const artifact = await loadArtifact();
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  const receipt = await contract.deploymentTransaction().wait();
  const address = await contract.getAddress();
  return { address, blockNumber: receipt.blockNumber, contract, artifact };
}

// Solidity fills these compiler-provided ranges with constructor values.
// Compare the remaining runtime code, then validate this contract's admin below.
function matchesRuntime(code, artifact) {
  if (code === "0x" || code.length !== artifact.deployedBytecode.length) return false;
  const normalize = (value) => {
    const bytes = value.slice(2).toLowerCase().match(/../g);
    for (const { start, length } of Object.values(artifact.immutableReferences ?? {}).flat()) {
      bytes.fill("00", start, start + length);
    }
    return bytes.join("");
  };
  return normalize(code) === normalize(artifact.deployedBytecode);
}

export async function loadOrDeploy(provider, signer, deploymentPath = DEPLOYMENT_PATH) {
  const artifact = await loadArtifact();
  const chainId = Number((await provider.getNetwork()).chainId);
  let previous;
  try {
    previous = JSON.parse(await readFile(deploymentPath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
  }

  // RPC failures must propagate: a temporary read failure is not a reason to
  // replace a healthy deployment and switch the demo to empty state.
  if (previous?.address && previous.chainId === chainId) {
    const code = await provider.getCode(previous.address);
    if (matchesRuntime(code, artifact)) {
      const contract = new Contract(previous.address, artifact.abi, signer);
      if ((await contract.admin()).toLowerCase() === (await signer.getAddress()).toLowerCase()) {
        return {
          address: previous.address,
          blockNumber: previous.blockNumber ?? 0,
          contract,
          artifact,
          reused: true,
        };
      }
    }
  }

  const deployed = await deployNew(provider, signer);
  await mkdir(dirname(deploymentPath), { recursive: true });
  await writeFile(
    deploymentPath,
    JSON.stringify(
      { address: deployed.address, blockNumber: deployed.blockNumber, chainId },
      null,
      2,
    ),
  );
  return { ...deployed, reused: false };
}
