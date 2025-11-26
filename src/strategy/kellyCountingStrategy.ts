import { Strategy } from '../game';
import { Hand, Card, Action, Rank } from '../types';

/**
 * Kelly Criterion betting with Hi-Lo card counting
 * Uses the Kelly formula to determine optimal bet sizing based on player edge
 * 
 * Kelly Criterion: f* = (bp - q) / b
 * where:
 *   f* = fraction of bankroll to bet
 *   b = odds received on the bet (1 for even money)
 *   p = probability of winning
 *   q = probability of losing (1 - p)
 * 
 * For blackjack: bet = edge * bankroll
 * We use fractional Kelly (typically 1/2 or 1/4) to reduce variance
 */
export class KellyCountingStrategy implements Strategy {
    private runningCount: number = 0;
    private decksRemaining: number = 6;
    private readonly kellyFraction: number;
    private readonly minBet: number;

    /**
     * @param kellyFraction - Fraction of full Kelly to use (0.5 = half Kelly, safer)
     * @param minBet - Minimum bet size
     */
    constructor(kellyFraction: number = 0.5, minBet: number = 10) {
        this.kellyFraction = kellyFraction;
        this.minBet = minBet;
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
    }

    setDecksRemaining(decks: number): void {
        this.decksRemaining = decks;
    }

    getTrueCount(): number {
        if (this.decksRemaining <= 0) return 0;
        return Math.round(this.runningCount / this.decksRemaining);
    }

    /**
     * Calculate player edge based on true count
     * Empirical formula: edge ≈ (true_count - 1) * 0.5%
     */
    private getPlayerEdge(): number {
        const trueCount = this.getTrueCount();

        // Base house edge with basic strategy
        const baseEdge = -0.005; // -0.5%

        // Each true count point is worth approximately 0.5% advantage
        const countAdvantage = (trueCount - 1) * 0.005;

        return baseEdge + countAdvantage;
    }

    getBet(minBet: number, maxBet: number, bankroll: number): number {
        const edge = this.getPlayerEdge();

        // Only bet more when we have an edge
        if (edge <= 0) {
            return minBet;
        }

        // Kelly Criterion: bet = edge * bankroll * kelly_fraction
        const kellyBet = edge * bankroll * this.kellyFraction;

        // Ensure bet is within table limits and reasonable
        const bet = Math.max(minBet, Math.min(kellyBet, maxBet));

        // Round to nearest $5 for realism
        return Math.round(bet / 5) * 5;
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

        // Count-based deviations
        if (playerValue === 16 && dealerValue === 8 && trueCount >= 4) return true;
        if (playerValue === 15 && dealerValue === 9 && trueCount >= 2) return true;
        if (playerValue === 14 && dealerValue === 10 && trueCount <= -3) return true;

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

        // Soft 13-16
        if (playerValue >= 13 && playerValue <= 16) {
            if (canDouble && dealerValue >= 4 && dealerValue <= 6) return Action.Double;
            // Count deviation: Double soft 13-15 vs 5 at +1
            if (canDouble && dealerValue === 5 && trueCount >= 1) return Action.Double;
            return Action.Hit;
        }

        return Action.Hit;
    }

    private getHardHandAction(playerValue: number, dealerValue: number, canDouble: boolean, trueCount: number): Action {
        // 17 or higher: Always stand
        if (playerValue >= 17) return Action.Stand;

        // 16: Stand against dealer 2-6, hit against 7+
        if (playerValue === 16) {
            if (dealerValue >= 2 && dealerValue <= 6) return Action.Stand;
            if (dealerValue === 10 && trueCount >= 0) return Action.Stand;
            if (dealerValue === 9 && trueCount >= 5) return Action.Stand;
            return Action.Hit;
        }

        // 15: Stand against dealer 2-6, otherwise hit
        if (playerValue === 15) {
            if (dealerValue >= 2 && dealerValue <= 6) return Action.Stand;
            if (dealerValue === 10 && trueCount >= 4) return Action.Stand;
            return Action.Hit;
        }

        // 13-14: Stand against dealer 2-6, otherwise hit
        if (playerValue >= 13 && playerValue <= 14) {
            if (dealerValue >= 2 && dealerValue <= 6) return Action.Stand;
            return Action.Hit;
        }

        // 12: Stand against dealer 4-6, otherwise hit
        if (playerValue === 12) {
            if (dealerValue >= 4 && dealerValue <= 6) return Action.Stand;
            if (dealerValue === 3 && trueCount >= 2) return Action.Stand;
            if (dealerValue === 2 && trueCount >= 3) return Action.Stand;
            return Action.Hit;
        }

        // 11: Always double if possible, otherwise hit
        if (playerValue === 11) {
            if (canDouble) return Action.Double;
            return Action.Hit;
        }

        // 10: Double against dealer 2-9, otherwise hit
        if (playerValue === 10) {
            if (canDouble && dealerValue <= 9) return Action.Double;
            if (canDouble && dealerValue === 10 && trueCount >= 4) return Action.Double;
            if (canDouble && dealerValue === 11 && trueCount >= 4) return Action.Double;
            return Action.Hit;
        }

        // 9: Double against dealer 3-6, otherwise hit
        if (playerValue === 9) {
            if (canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
            if (canDouble && dealerValue === 2 && trueCount >= 1) return Action.Double;
            if (canDouble && dealerValue === 7 && trueCount >= 3) return Action.Double;
            return Action.Hit;
        }

        // 8 or less: Always hit
        return Action.Hit;
    }

    // Expose count for statistics
    getRunningCount(): number {
        return this.runningCount;
    }
}
