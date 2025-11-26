import { Strategy } from '../game';
import { Hand, Card, Action, Rank } from '../types';

/**
 * Wonging (Back-Counting) Strategy
 * Named after Stanford Wong who popularized this technique
 * 
 * Key concept: Only play when you have an advantage
 * - Watch the table and count cards without playing
 * - "Wong in" when count becomes favorable (typically +2 or higher)
 * - "Wong out" when count drops back to neutral/negative
 * - This maximizes edge by avoiding negative expectation situations
 * 
 * In a real casino, this is done by standing behind the table and watching.
 * In our simulator, we'll return a bet of 0 when we don't want to play.
 */
export class WongingStrategy implements Strategy {
    private runningCount: number = 0;
    private decksRemaining: number = 6;
    private readonly wongInCount: number;
    private readonly wongOutCount: number;
    private readonly baseBet: number;
    private readonly maxBet: number;
    private isWongedIn: boolean = false;

    /**
     * @param wongInCount - True count threshold to start playing (default: +2)
     * @param wongOutCount - True count threshold to stop playing (default: +1)
     * @param baseBet - Base bet when count is at wong-in threshold
     * @param maxBet - Maximum bet at very high counts
     */
    constructor(
        wongInCount: number = 2,
        wongOutCount: number = 1,
        baseBet: number = 25,
        maxBet: number = 500
    ) {
        this.wongInCount = wongInCount;
        this.wongOutCount = wongOutCount;
        this.baseBet = baseBet;
        this.maxBet = maxBet;
    }

    observeCard(card: Card): void {
        const value = this.getCardValue(card);

        if (value >= 2 && value <= 6) {
            this.runningCount++;
        } else if (value >= 10 || card.rank === Rank.Ace) {
            this.runningCount--;
        }
    }

    onShuffle(): void {
        this.runningCount = 0;
        this.decksRemaining = 6;
        this.isWongedIn = false;
    }

    setDecksRemaining(decks: number): void {
        this.decksRemaining = decks;
    }

    getTrueCount(): number {
        if (this.decksRemaining <= 0) return 0;
        return Math.round(this.runningCount / this.decksRemaining);
    }

    /**
     * Wonging bet strategy:
     * - Return 0 (don't play) when count is below threshold
     * - Bet proportionally to advantage when count is favorable
     */
    getBet(minBet: number, maxBet: number, bankroll: number): number {
        const trueCount = this.getTrueCount();

        // Wong out: Stop playing when count drops
        if (this.isWongedIn && trueCount < this.wongOutCount) {
            this.isWongedIn = false;
        }

        // Wong in: Start playing when count is favorable
        if (!this.isWongedIn && trueCount >= this.wongInCount) {
            this.isWongedIn = true;
        }

        // Don't play if not wonged in
        if (!this.isWongedIn) {
            return minBet; // In simulator, we still need to bet minimum
        }

        // Aggressive betting when wonged in
        // Bet increases with count: baseBet * (trueCount - wongInCount + 1)
        const countAdvantage = trueCount - this.wongInCount + 1;
        const bet = this.baseBet * Math.max(1, countAdvantage);

        return Math.max(minBet, Math.min(bet, Math.min(maxBet, this.maxBet)));
    }

    getAction(
        playerHand: Hand,
        dealerUpCard: Card,
        canDouble: boolean,
        canSplit: boolean,
        canSurrender: boolean
    ): Action {
        const dealerValue = this.getCardValue(dealerUpCard);
        const [playerValue, isSoft] = playerHand.getValue();
        const trueCount = this.getTrueCount();

        // Check for pair splitting with count deviations
        if (canSplit && playerHand.isPair()) {
            if (this.shouldSplit(playerHand.cards[0], dealerValue, trueCount)) {
                return Action.Split;
            }
        }

        // Check for surrender with count deviations
        if (canSurrender && this.shouldSurrender(playerValue, isSoft, dealerValue, trueCount)) {
            return Action.Surrender;
        }

        // Soft hands
        if (isSoft) {
            return this.getSoftHandAction(playerValue, dealerValue, canDouble, trueCount);
        }

        // Hard hands with count deviations
        return this.getHardHandAction(playerValue, dealerValue, canDouble, trueCount);
    }

    private getCardValue(card: Card): number {
        if (card.rank === Rank.Ace) return 11;
        if ([Rank.Jack, Rank.Queen, Rank.King].includes(card.rank)) return 10;
        return parseInt(card.rank);
    }

    private shouldSplit(card: Card, dealerValue: number, trueCount: number): boolean {
        const cardValue = this.getCardValue(card);

        // Always split aces and 8s
        if (cardValue === 11 || cardValue === 8) return true;

        // Never split 10s, 5s, or 4s
        if (cardValue === 10 || cardValue === 5 || cardValue === 4) return false;

        // Split 2s, 3s, 6s, 7s against dealer 2-7
        if ([2, 3, 6, 7].includes(cardValue)) {
            return dealerValue >= 2 && dealerValue <= 7;
        }

        // Split 9s against dealer 2-9 except 7
        if (cardValue === 9) {
            return (dealerValue >= 2 && dealerValue <= 6) || (dealerValue === 8 || dealerValue === 9);
        }

        return false;
    }

    private shouldSurrender(playerValue: number, isSoft: boolean, dealerValue: number, trueCount: number): boolean {
        if (isSoft) return false;

        // Basic surrender
        if (playerValue === 16 && dealerValue >= 9) return true;
        if (playerValue === 15 && dealerValue === 10) return true;

        // Aggressive count-based deviations (we're only playing good counts)
        if (playerValue === 16 && dealerValue === 8 && trueCount >= 4) return true;
        if (playerValue === 15 && dealerValue === 9 && trueCount >= 2) return true;
        if (playerValue === 14 && dealerValue === 10 && trueCount <= 3) return true;

        return false;
    }

    private getSoftHandAction(playerValue: number, dealerValue: number, canDouble: boolean, trueCount: number): Action {
        // Soft 19-21: Always stand
        if (playerValue >= 19) return Action.Stand;

        // Soft 18
        if (playerValue === 18) {
            if (dealerValue >= 9) return Action.Hit;
            if (canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
            return Action.Stand;
        }

        // Soft 17
        if (playerValue === 17) {
            if (canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
            return Action.Hit;
        }

        // Soft 13-16: More aggressive doubling with high counts
        if (playerValue >= 13 && playerValue <= 16) {
            if (canDouble && dealerValue >= 4 && dealerValue <= 6) return Action.Double;
            if (canDouble && dealerValue === 3 && trueCount >= 3) return Action.Double;
            return Action.Hit;
        }

        return Action.Hit;
    }

    private getHardHandAction(playerValue: number, dealerValue: number, canDouble: boolean, trueCount: number): Action {
        // 17 or higher: Always stand
        if (playerValue >= 17) return Action.Stand;

        // 16: More aggressive standing with high counts
        if (playerValue === 16) {
            if (dealerValue >= 2 && dealerValue <= 6) return Action.Stand;
            if (dealerValue === 10 && trueCount >= 0) return Action.Stand;
            if (dealerValue === 9 && trueCount >= 4) return Action.Stand;
            return Action.Hit;
        }

        // 15
        if (playerValue === 15) {
            if (dealerValue >= 2 && dealerValue <= 6) return Action.Stand;
            if (dealerValue === 10 && trueCount >= 3) return Action.Stand;
            return Action.Hit;
        }

        // 13-14
        if (playerValue >= 13 && playerValue <= 14) {
            if (dealerValue >= 2 && dealerValue <= 6) return Action.Stand;
            return Action.Hit;
        }

        // 12
        if (playerValue === 12) {
            if (dealerValue >= 4 && dealerValue <= 6) return Action.Stand;
            if (dealerValue === 3 && trueCount >= 1) return Action.Stand;
            if (dealerValue === 2 && trueCount >= 2) return Action.Stand;
            return Action.Hit;
        }

        // 11: Always double
        if (playerValue === 11) {
            return canDouble ? Action.Double : Action.Hit;
        }

        // 10: Aggressive doubling
        if (playerValue === 10) {
            if (canDouble && dealerValue <= 9) return Action.Double;
            if (canDouble && dealerValue === 10 && trueCount >= 3) return Action.Double;
            if (canDouble && dealerValue === 11 && trueCount >= 3) return Action.Double;
            return Action.Hit;
        }

        // 9: Aggressive doubling with high counts
        if (playerValue === 9) {
            if (canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
            if (canDouble && dealerValue === 2 && trueCount >= 1) return Action.Double;
            if (canDouble && dealerValue === 7 && trueCount >= 2) return Action.Double;
            return Action.Hit;
        }

        // 8 or less: Always hit
        return Action.Hit;
    }

    // Expose count and wonging status for statistics
    getRunningCount(): number {
        return this.runningCount;
    }

    isCurrentlyWongedIn(): boolean {
        return this.isWongedIn;
    }
}
