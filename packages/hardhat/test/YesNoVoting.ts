import { expect } from "chai";
import { network } from "hardhat";
import type { Abi_YesNoVoting } from "../generated/abis/YesNoVoting.js";
import { loadAndExecuteDeploymentsFromFiles } from "../rocketh/environment.js";

const { provider, networkHelpers, ethers } = await network.create();

// Фикстура: разворачивает контракт тем же скриптом, что и yarn deploy
async function deployFixture() {
  const env = await loadAndExecuteDeploymentsFromFiles({ provider });
  const { address, abi } = env.get<Abi_YesNoVoting>("YesNoVoting");
  const voting = await ethers.getContractAt(abi, address);
  const [owner, alice, bob] = await ethers.getSigners();
  return { voting, owner, alice, bob };
}

describe("YesNoVoting", function () {
  describe("Развёртывание", function () {
    it("задаёт владельца, вопрос и открывает голосование", async function () {
      const { voting, owner } = await networkHelpers.loadFixture(deployFixture);
      expect(await voting.owner()).to.equal(owner.address);
      expect(await voting.question()).to.equal("Перенести защиту итоговых проектов на следующую неделю?");
      expect(await voting.isOpen()).to.equal(true);
    });
  });

  describe("Функция записи vote()", function () {
    it("учитывает голос «За» и «Против» и меняет состояние", async function () {
      const { voting, alice, bob } = await networkHelpers.loadFixture(deployFixture);

      await voting.connect(alice).vote(true);
      await voting.connect(bob).vote(false);

      expect(await voting.yesVotes()).to.equal(1n);
      expect(await voting.noVotes()).to.equal(1n);
      expect(await voting.hasVoted(alice.address)).to.equal(true);

      const [yes, no, total, open] = await voting.getResults();
      expect([yes, no, total, open]).to.deep.equal([1n, 1n, 2n, true]);

      const [voted, support] = await voting.getVoteOf(alice.address);
      expect(voted).to.equal(true);
      expect(support).to.equal(true);
    });
  });

  describe("Событие VoteCast", function () {
    it("генерируется с адресом голосующего, выбором и текущими итогами", async function () {
      const { voting, alice } = await networkHelpers.loadFixture(deployFixture);

      await expect(voting.connect(alice).vote(true)).to.emit(voting, "VoteCast").withArgs(alice.address, true, 1n, 0n);
    });
  });

  describe("Проверки require", function () {
    it("не даёт проголосовать повторно (Already voted)", async function () {
      const { voting, alice } = await networkHelpers.loadFixture(deployFixture);

      await voting.connect(alice).vote(true);
      await expect(voting.connect(alice).vote(false)).to.be.revertedWith("Already voted");
      expect(await voting.yesVotes()).to.equal(1n);
      expect(await voting.noVotes()).to.equal(0n);
    });

    it("не даёт завершить голосование не владельцу (Only owner can do this)", async function () {
      const { voting, alice } = await networkHelpers.loadFixture(deployFixture);
      await expect(voting.connect(alice).closeVoting()).to.be.revertedWith("Only owner can do this");
    });

    it("после завершения голосования голосовать нельзя (Voting is closed)", async function () {
      const { voting, owner, bob } = await networkHelpers.loadFixture(deployFixture);

      await expect(voting.connect(owner).closeVoting()).to.emit(voting, "VotingClosed").withArgs(0n, 0n);
      await expect(voting.connect(bob).vote(true)).to.be.revertedWith("Voting is closed");
    });
  });
});
