// SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

/**
 * @title YesNoVoting
 * @notice Прозрачное голосование «За / Против» по одному вопросу.
 *         Каждый адрес может проголосовать только один раз.
 *         Владелец контракта может досрочно завершить голосование.
 * @author Беляев Максим Юрьевич
 */
contract YesNoVoting {
    // ---------------------------------------------------------------------
    // Состояние
    // ---------------------------------------------------------------------

    /// Адрес владельца (организатора голосования)
    address public immutable owner;

    /// Текст вопроса, вынесенного на голосование
    string public question;

    /// Количество голосов «За»
    uint256 public yesVotes;

    /// Количество голосов «Против»
    uint256 public noVotes;

    /// Открыто ли голосование
    bool public isOpen;

    /// Голосовал ли адрес
    mapping(address => bool) public hasVoted;

    /// Какой выбор сделал адрес (true — «За», false — «Против»)
    mapping(address => bool) private choiceOf;

    // ---------------------------------------------------------------------
    // События
    // ---------------------------------------------------------------------

    /// Генерируется при каждом принятом голосе
    event VoteCast(address indexed voter, bool support, uint256 yesVotes, uint256 noVotes);

    /// Генерируется при завершении голосования владельцем
    event VotingClosed(uint256 yesVotes, uint256 noVotes);

    // ---------------------------------------------------------------------
    // Модификаторы
    // ---------------------------------------------------------------------

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can do this");
        _;
    }

    modifier whenOpen() {
        require(isOpen, "Voting is closed");
        _;
    }

    // ---------------------------------------------------------------------
    // Конструктор
    // ---------------------------------------------------------------------

    constructor(address _owner, string memory _question) {
        require(_owner != address(0), "Owner is zero address");
        require(bytes(_question).length > 0, "Question is empty");
        owner = _owner;
        question = _question;
        isOpen = true;
    }

    // ---------------------------------------------------------------------
    // Функции записи (изменяют состояние)
    // ---------------------------------------------------------------------

    /**
     * @notice Отдать голос. support = true — «За», false — «Против».
     * @dev Повторное голосование запрещено проверкой require.
     */
    function vote(bool support) external whenOpen {
        require(!hasVoted[msg.sender], "Already voted");

        hasVoted[msg.sender] = true;
        choiceOf[msg.sender] = support;

        if (support) {
            yesVotes += 1;
        } else {
            noVotes += 1;
        }

        emit VoteCast(msg.sender, support, yesVotes, noVotes);
    }

    /**
     * @notice Завершить голосование. Доступно только владельцу.
     */
    function closeVoting() external onlyOwner whenOpen {
        isOpen = false;
        emit VotingClosed(yesVotes, noVotes);
    }

    // ---------------------------------------------------------------------
    // Функции чтения (view)
    // ---------------------------------------------------------------------

    /**
     * @notice Итоги голосования одним вызовом.
     * @return yes голоса «За»
     * @return no голоса «Против»
     * @return total всего голосов
     * @return open открыто ли голосование
     */
    function getResults() external view returns (uint256 yes, uint256 no, uint256 total, bool open) {
        return (yesVotes, noVotes, yesVotes + noVotes, isOpen);
    }

    /**
     * @notice Узнать, как проголосовал адрес.
     * @return voted голосовал ли адрес
     * @return support выбор адреса (имеет смысл только если voted = true)
     */
    function getVoteOf(address voter) external view returns (bool voted, bool support) {
        return (hasVoted[voter], choiceOf[voter]);
    }

    /**
     * @notice Текущий лидер: 1 — «За», 2 — «Против», 0 — ничья.
     */
    function leader() external view returns (uint8) {
        if (yesVotes > noVotes) return 1;
        if (noVotes > yesVotes) return 2;
        return 0;
    }
}
