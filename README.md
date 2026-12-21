# YesNo Voting — DApp для прозрачного голосования «За / Против»

Итоговый проект по дисциплине «Основы технологии блокчейн».
Автор: Беляев Максим Юрьевич.

Каждый адрес может проголосовать только один раз, итоги хранятся в смарт-контракте
и видны всем. Владелец контракта может завершить голосование.

## Стек

- Solidity 0.8.30, Hardhat 3 (компилятор solc-js из npm-пакета `solc`)
- Scaffold-ETH-2: Next.js, wagmi, viem, RainbowKit (MetaMask)
- Тесты: Mocha + Chai (`@nomicfoundation/hardhat-ethers-chai-matchers`)

## Структура

```
packages/hardhat/contracts/YesNoVoting.sol        смарт-контракт
packages/hardhat/deploy/00_deploy_yes_no_voting.ts скрипт развёртывания
packages/hardhat/test/YesNoVoting.ts               unit-тесты
packages/nextjs/app/page.tsx                       главная страница
packages/nextjs/app/results/page.tsx               страница чтения (итоги, журнал событий)
packages/nextjs/app/vote/page.tsx                  страница записи (голосование, статус транзакции)
```

## Запуск

Нужны Node.js ≥ 20 и Yarn.

```bash
yarn install
yarn chain     # терминал 1: локальная сеть Hardhat
yarn deploy    # терминал 2: развернуть контракт
yarn start     # терминал 3: фронтенд на http://localhost:3000
yarn test      # unit-тесты контракта
```

Для работы через MetaMask добавьте в кошелёк сеть `http://127.0.0.1:8545`, chainId `31337`,
и импортируйте один из тестовых аккаунтов Hardhat (или пополните свой адрес кнопкой Faucet).
