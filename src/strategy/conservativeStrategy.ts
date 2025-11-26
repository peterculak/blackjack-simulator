import { Strategy } from '../game';
import { Hand, Card, Action, Rank } from '../types';

/**
 * Conservative "Never-Bust" Strategy
 * 
 * Philosophy: Minimize risk by never voluntarily busting
 * - Never hit on hard 12 or higher (let the dealer bust)
 * - Only double on very strong hands
 * - Avoid risky splits
 * - Conservative flat betting
 * 
 * This strategy has a higher house edge than basic strategy (~2-3%)
 * but appeals to risk-averse players who hate busting
 */
export class ConservativeStrategy implements Strategy {
    private readonly baseBet: number;

    constructor(baseBet: number = 10) {
        this.baseBet = baseBet;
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

        // Conservative surrender: Only on worst hands against strong dealer
        if (canSurrender && this.shouldSurrender(playerValue, isSoft, dealerValue)) {
            return Action.Surrender;
        }

        // Conservative pair splitting: Only split aces and 8s
        if (canSplit && playerHand.isPair()) {
            if (this.shouldSplit(playerHand.cards[0], dealerValue)) {
                return Action.Split;
            }
        }

        // Soft hands: Can't bust, so more willing to hit
        if (isSoft) {
            return this.getSoftHandAction(playerValue, dealerValue, canDouble);
        }

        // Hard hands: VERY conservative - never bust!
        return this.getHardHandAction(playerValue, dealerValue, canDouble);
    }

    getBet(minBet: number, maxBet: number, bankroll: number): number {
        // Conservative flat betting - always bet the same amount
        return Math.max(minBet, Math.min(this.baseBet, maxBet));
    }

    private getCardValue(card: Card): number {
        if (card.rank === Rank.Ace) return 11;
        if ([Rank.Jack, Rank.Queen, Rank.King].includes(card.rank)) return 10;
        return parseInt(card.rank);
    }

    private shouldSplit(card: Card, dealerValue: number): boolean {
        const cardValue = this.getCardValue(card);

        // Only split aces and 8s (the two universally agreed splits)
        if (cardValue === 11 || cardValue === 8) return true;

        // Never split anything else (too risky)
        return false;
    }

    private shouldSurrender(playerValue: number, isSoft: boolean, dealerValue: number): boolean {
        // Only surrender on the absolute worst hands
        if (isSoft) return false;

        // Surrender 16 vs dealer Ace or 10 (worst possible situation)
        if (playerValue === 16 && (dealerValue === 11 || dealerValue === 10)) return true;

        // Surrender 15 vs dealer Ace
        if (playerValue === 15 && dealerValue === 11) return true;

        return false;
    }

    private getSoftHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
        // Soft 19-21: Always stand (very strong)
        if (playerValue >= 19) return Action.Stand;

        // Soft 18: Stand unless dealer shows 9, 10, or Ace
        if (playerValue === 18) {
            if (dealerValue >= 9) return Action.Hit;
            return Action.Stand;
        }

        // Soft 17: Only double against dealer's weakest cards (5-6)
        if (playerValue === 17) {
            if (canDouble && (dealerValue === 5 || dealerValue === 6)) return Action.Double;
            return Action.Hit;
        }

        // Soft 13-16: Only double against dealer 6
        if (playerValue >= 13 && playerValue <= 16) {
            if (canDouble && dealerValue === 6) return Action.Double;
            return Action.Hit;
        }

        // Soft 12 or less: Always hit (can't bust)
        return Action.Hit;
    }

    private getHardHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
        // 17 or higher: ALWAYS stand (never risk busting)
        if (playerValue >= 17) return Action.Stand;

        // 16: Stand (never hit - too risky!)
        if (playerValue === 16) return Action.Stand;

        // 15: Stand (never hit - too risky!)
        if (playerValue === 15) return Action.Stand;

        // 14: Stand (never hit - too risky!)
        if (playerValue === 14) return Action.Stand;

        // 13: Stand (never hit - too risky!)
        if (playerValue === 13) return Action.Stand;

        // 12: Stand (never hit - might bust!)
        if (playerValue === 12) return Action.Stand;

        // 11: Always double (can't bust, and 11 is strong)
        if (playerValue === 11) {
            return canDouble ? Action.Double : Action.Hit;
        }

        // 10: Double only against dealer's weak cards (2-6)
        if (playerValue === 10) {
            if (canDouble && dealerValue >= 2 && dealerValue <= 6) return Action.Double;
            return Action.Hit;
        }

        // 9: Double only against dealer's weakest cards (5-6)
        if (playerValue === 9) {
            if (canDouble && (dealerValue === 5 || dealerValue === 6)) return Action.Double;
            return Action.Hit;
        }

        // 8 or less: Always hit (can't bust)
        return Action.Hit;
    }
}
