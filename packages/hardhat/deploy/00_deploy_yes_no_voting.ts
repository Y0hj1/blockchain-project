import { deployScript, artifacts } from "../rocketh/deploy.js";

/**
 * Разворачивает контракт YesNoVoting.
 * Владелец — аккаунт deployer, вопрос задаётся вторым аргументом конструктора.
 */
export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;

    const voting = await env.deploy("YesNoVoting", {
      account: deployer,
      artifact: artifacts.YesNoVoting,
      args: [deployer, "Перенести защиту итоговых проектов на следующую неделю?"],
    });

    const question = await env.read(voting, { functionName: "question" });
    console.log("🗳  Вопрос голосования:", question);
  },
  {
    tags: ["YesNoVoting"],
  },
);
