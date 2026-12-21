"use client";

import { useState } from "react";
import Link from "next/link";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
} from "@heroicons/react/24/solid";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

type TxState =
  | { kind: "idle" }
  | { kind: "pending"; text: string }
  | { kind: "success"; text: string; hash?: string }
  | { kind: "error"; text: string };

// Переводим типовые ошибки контракта и кошелька на понятный язык
const humanError = (e: unknown): string => {
  const msg = (e as { shortMessage?: string; message?: string })?.shortMessage ?? (e as Error)?.message ?? String(e);
  if (msg.includes("Already voted")) return "Вы уже голосовали с этого адреса. Повторное голосование запрещено.";
  if (msg.includes("Voting is closed")) return "Голосование завершено, новые голоса не принимаются.";
  if (msg.includes("Only owner")) return "Завершить голосование может только владелец контракта.";
  if (/rejected|denied/i.test(msg)) return "Транзакция отклонена в кошельке.";
  return msg;
};

const VotePage: NextPage = () => {
  const { address, isConnected } = useAccount();
  const [tx, setTx] = useState<TxState>({ kind: "idle" });

  const { data: question } = useScaffoldReadContract({ contractName: "YesNoVoting", functionName: "question" });
  const { data: isOpen } = useScaffoldReadContract({ contractName: "YesNoVoting", functionName: "isOpen" });
  const { data: owner } = useScaffoldReadContract({ contractName: "YesNoVoting", functionName: "owner" });
  const { data: myVote } = useScaffoldReadContract({
    contractName: "YesNoVoting",
    functionName: "getVoteOf",
    args: [address],
    query: { enabled: !!address },
  });

  const { writeContractAsync, isMining } = useScaffoldWriteContract({ contractName: "YesNoVoting" });

  const isOwner = !!address && !!owner && address.toLowerCase() === owner.toLowerCase();
  const alreadyVoted = !!myVote?.[0];

  const castVote = async (support: boolean) => {
    setTx({ kind: "pending", text: "Подтвердите транзакцию в кошельке и дождитесь включения в блок…" });
    try {
      // writeContractAsync сначала симулирует вызов, затем ждёт подписи и включения транзакции в блок
      const hash = await writeContractAsync({ functionName: "vote", args: [support] });
      if (!hash) {
        setTx({ kind: "error", text: "Транзакция не отправлена." });
        return;
      }
      setTx({ kind: "success", text: `Ваш голос «${support ? "За" : "Против"}» записан в блокчейн.`, hash });
    } catch (e) {
      setTx({ kind: "error", text: humanError(e) });
    }
  };

  const closeVoting = async () => {
    setTx({ kind: "pending", text: "Завершаем голосование…" });
    try {
      const hash = await writeContractAsync({ functionName: "closeVoting" });
      setTx({ kind: "success", text: "Голосование завершено.", hash: hash ?? undefined });
    } catch (e) {
      setTx({ kind: "error", text: humanError(e) });
    }
  };

  return (
    <div className="flex flex-col items-center grow pt-10 px-5 pb-16">
      <div className="w-full max-w-2xl">
        <h1 className="text-3xl font-bold mb-1">Голосование</h1>
        <p className="opacity-70 mb-6">Голос отправляется транзакцией, которую нужно подписать в MetaMask.</p>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm">
          <p className="text-sm opacity-60 mb-1">Вопрос</p>
          <p className="text-xl font-semibold mb-6">{question ?? "Загрузка…"}</p>

          {!isConnected ? (
            <div className="alert alert-info">
              <span>Подключите кошелёк (кнопка «Connect Wallet» вверху справа), чтобы проголосовать.</span>
            </div>
          ) : isOpen === false ? (
            <div className="alert alert-warning">
              <span>Голосование завершено. Итоги — на странице «Итоги».</span>
            </div>
          ) : (
            <>
              {alreadyVoted && (
                <div className="alert mb-4">
                  <span>
                    Вы уже проголосовали: <b>{myVote?.[1] ? "«За»" : "«Против»"}</b>. Повторный голос будет отклонён
                    контрактом.
                  </span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <button
                  className="btn btn-success btn-lg h-24 text-xl"
                  disabled={isMining}
                  onClick={() => castVote(true)}
                >
                  <HandThumbUpIcon className="h-7 w-7" /> За
                </button>
                <button
                  className="btn btn-error btn-lg h-24 text-xl"
                  disabled={isMining}
                  onClick={() => castVote(false)}
                >
                  <HandThumbDownIcon className="h-7 w-7" /> Против
                </button>
              </div>
            </>
          )}

          {/* Статус транзакции: загрузка / успех / ошибка */}
          <div className="mt-6" data-testid="tx-status">
            {tx.kind === "pending" && (
              <div className="alert">
                <span className="loading loading-spinner" />
                <span>{tx.text}</span>
              </div>
            )}
            {tx.kind === "success" && (
              <div className="alert alert-success">
                <CheckCircleIcon className="h-6 w-6" />
                <div>
                  <p className="font-semibold">Успех! {tx.text}</p>
                  {tx.hash && (
                    <p className="text-xs break-all">
                      Хеш транзакции:{" "}
                      <Link className="link" href={`/blockexplorer/transaction/${tx.hash}`}>
                        {tx.hash}
                      </Link>
                    </p>
                  )}
                </div>
              </div>
            )}
            {tx.kind === "error" && (
              <div className="alert alert-error">
                <ExclamationTriangleIcon className="h-6 w-6" />
                <div>
                  <p className="font-semibold">Ошибка</p>
                  <p className="text-sm">{tx.text}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {isOwner && isOpen && (
          <div className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm mt-6">
            <h2 className="text-lg font-semibold mb-2">Панель организатора</h2>
            <p className="text-sm opacity-70 mb-4">Вы владелец контракта и можете завершить голосование.</p>
            <button className="btn btn-outline btn-warning" disabled={isMining} onClick={closeVoting}>
              Завершить голосование
            </button>
          </div>
        )}

        <div className="text-center mt-6">
          <Link href="/results" className="link">
            Смотреть итоги →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default VotePage;
