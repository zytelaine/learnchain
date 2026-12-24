import type { Contract, InterfaceAbi, Provider, Signer } from "ethers";

interface LearningPointsArtifact {
  abi: InterfaceAbi;
  bytecode: string;
  deployedBytecode: string;
  immutableReferences: Record<string, Array<{ start: number; length: number }>>;
}

interface Deployment {
  address: string;
  blockNumber: number;
  contract: Contract;
  artifact: LearningPointsArtifact;
}

type DeploymentProvider = Pick<Provider, "getNetwork" | "getCode">;

export function loadArtifact(): Promise<LearningPointsArtifact>;
export function deployNew(provider: DeploymentProvider, signer: Signer): Promise<Deployment>;
export function loadOrDeploy(
  provider: DeploymentProvider,
  signer: Signer,
  deploymentPath?: string,
): Promise<Deployment & { reused: boolean }>;
