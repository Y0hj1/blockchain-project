"use client";

import Link from "next/link";
import { Address } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { ChartBarIcon, HandRaisedIcon } from "@heroicons/react/24/outline";
import { useScaffoldReadContract, useTargetNetwork } from "~~/hooks/scaffold-eth";

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const { data: question } = useScaffoldReadContract({ contractName: "YesNoVoting", functionName: "question" });

  return (
    <div className="flex flex-col items-center grow pt-10 px-5">
      <div className="max-w-2xl text-center">
        <p className="uppercase tracking-widest text-xs opacity-60 mb-2">Децентрализованное приложение</p>
        <h1 className="text-4xl font-bold mb-4">Голосование «За / Против»</h1>
        <p className="text-lg opacity-80">
          Каждый голос записывается в блокчейн. Один адрес — один голос, итоги видны всем и не могут быть изменены
          задним числом.
        </p>

        <div className="mt-8 rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm">
          <p className="text-sm opacity-60 mb-1">Вопрос на голосовании</p>
          <p className="text-xl font-semibold">{question ?? "Загрузка…"}</p>
        </div>

        <div className="flex flex-col items-center mt-6">
          <p className="text-sm opacity-60 mb-1">Подключённый кошелёк</p>
          {connectedAddress ? (
            <Address address={connectedAddress} chain={targetNetwork} />
          ) : (
            <p className="text-sm">не подключён — нажмите «Connect Wallet» в правом верхнем углу</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 mt-10 mb-16 w-full max-w-2xl">
        <Link
          href="/vote"
          className="rounded-2xl bg-primary text-primary-content p-6 flex flex-col items-center gap-2 hover:opacity-90"
        >
          <HandRaisedIcon className="h-8 w-8" />
          <span className="font-semibold text-lg">Проголосовать</span>
          <span className="text-sm opacity-80 text-center">подписать транзакцию в MetaMask</span>
        </Link>
        <Link
          href="/results"
          className="rounded-2xl bg-base-100 border border-base-300 p-6 flex flex-col items-center gap-2 hover:bg-base-200"
        >
          <ChartBarIcon className="h-8 w-8" />
          <span className="font-semibold text-lg">Итоги</span>
          <span className="text-sm opacity-70 text-center">данные читаются прямо из контракта</span>
        </Link>
      </div>
    </div>
  );
};

export default Home;
