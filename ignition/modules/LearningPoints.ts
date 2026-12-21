import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("LearningPointsModule", (m) => {
  const learningPoints = m.contract("LearningPoints");

  return { learningPoints };
});
