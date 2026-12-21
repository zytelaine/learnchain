import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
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

export async function loadOrDeploy(provider, signer) {
  const artifact = await loadArtifact();

  try {
    const previous = JSON.parse(await readFile(DEPLOYMENT_PATH, "utf8"));
    if (previous.address && (await provider.getCode(previous.address)) === artifact.deployedBytecode) {
      const contract = new Contract(previous.address, artifact.abi, signer);
      return {
        address: previous.address,
        blockNumber: previous.blockNumber ?? 0,
        contract,
        artifact,
        reused: true,
      };
    }
  } catch {
    // Missing or stale deployment state falls through to a fresh deployment.
  }

  const deployed = await deployNew(provider, signer);
  await mkdir(DEMO_DIR, { recursive: true });
  await writeFile(
    DEPLOYMENT_PATH,
    JSON.stringify(
      { address: deployed.address, blockNumber: deployed.blockNumber, chainId: 31337 },
      null,
      2,
    ),
  );
  return { ...deployed, reused: false };
}
