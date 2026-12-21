"use client";

import { useState } from "react";
import { Address, AddressInput } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { isAddress } from "viem";
import { useScaffoldEventHistory, useScaffoldReadContract, useTargetNetwork } from "~~/hooks/scaffold-eth";

const LEADER_TEXT: Record<number, string> = { 0: "Ничья", 1: "Лидирует «За»", 2: "Лидирует «Против»" };

const ResultsPage: NextPage = () => {
  const { targetNetwork } = useTargetNetwork();
  const [lookup, setLookup] = useState("");

  const { data: question } = useScaffoldReadContract({ contractName: "YesNoVoting", functionName: "question" });
  const { data: results, isLoading } = useScaffoldReadContract({
    contractName: "YesNoVoting",
    functionName: "getResults",
  });
  const { data: leader } = useScaffoldReadContract({ contractName: "YesNoVoting", functionName: "leader" });
  const { data: voteOf } = useScaffoldReadContract({
    contractName: "YesNoVoting",
    functionName: "getVoteOf",
    args: [isAddress(lookup) ? lookup : undefined],
    query: { enabled: isAddress(lookup) },
  });

  const { data: events } = useScaffoldEventHistory({
    contractName: "YesNoVoting",
    eventName: "VoteCast",
    watch: true,
  });

  const yes = Number(results?.[0] ?? 0n);
  const no = Number(results?.[1] ?? 0n);
  const total = Number(results?.[2] ?? 0n);
  const open = results?.[3];
  const yesPct = total ? Math.round((yes / total) * 100) : 0;
  const noPct = total ? 100 - yesPct : 0;

  return (
    <div className="flex flex-col items-center grow pt-10 px-5 pb-16">
      <div className="w-full max-w-3xl">
        <h1 className="text-3xl font-bold mb-1">Итоги голосования</h1>
        <p className="opacity-70 mb-6">Страница только читает данные из смарт-контракта, кошелёк не нужен.</p>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <p className="text-xl font-semibold">{question ?? "Загрузка…"}</p>
            {open !== undefined && (
              <span className={`badge ${open ? "badge-success" : "badge-error"} whitespace-nowrap`}>
                {open ? "Голосование открыто" : "Голосование завершено"}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="mt-6 flex justify-center">
              <span className="loading loading-spinner loading-lg" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4 mt-6 text-center">
                <div className="rounded-xl bg-success/15 p-4">
                  <p className="text-sm opacity-70">За</p>
                  <p className="text-4xl font-bold" data-testid="yes-count">
                    {yes}
                  </p>
                </div>
                <div className="rounded-xl bg-error/15 p-4">
                  <p className="text-sm opacity-70">Против</p>
                  <p className="text-4xl font-bold" data-testid="no-count">
                    {no}
                  </p>
                </div>
                <div className="rounded-xl bg-base-200 p-4">
                  <p className="text-sm opacity-70">Всего голосов</p>
                  <p className="text-4xl font-bold">{total}</p>
                </div>
              </div>

              <div className="mt-6 h-6 w-full rounded-full bg-base-300 overflow-hidden flex">
                <div className="bg-success h-full transition-all" style={{ width: `${yesPct}%` }} />
                <div className="bg-error h-full transition-all" style={{ width: `${noPct}%` }} />
              </div>
              <div className="flex justify-between text-sm mt-1 opacity-80">
                <span>За: {yesPct}%</span>
                <span className="font-semibold">{leader !== undefined ? LEADER_TEXT[leader] : ""}</span>
                <span>Против: {noPct}%</span>
              </div>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm mt-6">
          <h2 className="text-lg font-semibold mb-3">Проверить, как проголосовал адрес</h2>
          <AddressInput value={lookup} onChange={setLookup} placeholder="0x… адрес участника" />
          {isAddress(lookup) && voteOf && (
            <p className="mt-3">
              {voteOf[0] ? (
                <>
                  Адрес проголосовал <b>{voteOf[1] ? "«За»" : "«Против»"}</b>
                </>
              ) : (
                "Этот адрес ещё не голосовал"
              )}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm mt-6">
          <h2 className="text-lg font-semibold mb-3">Журнал событий VoteCast</h2>
          {!events || events.length === 0 ? (
            <p className="opacity-70">Голосов пока нет.</p>
          ) : (
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Блок</th>
                  <th>Участник</th>
                  <th>Выбор</th>
                  <th>Счёт после голоса</th>
                </tr>
              </thead>
              <tbody>
                {events.map(e => (
                  <tr key={`${e.transactionHash}-${e.logIndex}`}>
                    <td>{e.blockNumber?.toString()}</td>
                    <td>
                      <Address address={e.args.voter} chain={targetNetwork} size="sm" />
                    </td>
                    <td>
                      <span className={`badge ${e.args.support ? "badge-success" : "badge-error"}`}>
                        {e.args.support ? "За" : "Против"}
                      </span>
                    </td>
                    <td>
                      {e.args.yesVotes?.toString()} : {e.args.noVotes?.toString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
