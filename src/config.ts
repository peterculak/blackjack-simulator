export interface GameConfig {
    numDecks: number;
    penetration: number;
    dealerHitsSoft17: boolean;
    blackjackPayout: number; // 1.5 for 3:2, 1.2 for 6:5
    doubleAfterSplit: boolean;
    surrenderAllowed: boolean;
    maxSplits: number;
    minBet: number;
    maxBet: number;
}

export const DEFAULT_CONFIG: GameConfig = {
    numDecks: 6,
    penetration: 0.75,
    dealerHitsSoft17: false, // Dealer stands on soft 17 (better for player)
    blackjackPayout: 1.5, // 3:2 payout
    doubleAfterSplit: true,
    surrenderAllowed: true,
    maxSplits: 3,
    minBet: 10,
    maxBet: 1000
};
