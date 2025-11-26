import { Strategy } from '../game';
import { Hand, Card, Action, Rank } from '../types';

/**
 * Stand on 15+ Strategy
 * 
 * Simple rule: Always stand on hard 15 or higher
 * - More aggressive than conservative (which stands on 12+)
 * - Less aggressive than basic strategy (which hits 15-16 vs dealer 7+)
 * - Good for testing the impact of standing on stiff hands
 */
export class StandOn15Strategy implements Strategy {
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

        // Surrender on worst hands
        if (canSurrender && this.shouldSurrender(playerValue, isSoft, dealerValue)) {
            return Action.Surrender;
        }

        // Split aces and 8s
        if (canSplit && playerHand.isPair()) {
            if (this.shouldSplit(playerHand.cards[0], dealerValue)) {
                return Action.Split;
            }
        }

        // Soft hands: Use basic strategy (can't bust)
        if (isSoft) {
            return this.getSoftHandAction(playerValue, dealerValue, canDouble);
        }

        // Hard hands: Stand on 15+
        return this.getHardHandAction(playerValue, dealerValue, canDouble);
    }

    getBet(minBet: number, maxBet: number, bankroll: number): number {
        return Math.max(minBet, Math.min(this.baseBet, maxBet));
    }

    private getCardValue(card: Card): number {
        if (card.rank === Rank.Ace) return 11;
        if ([Rank.Jack, Rank.Queen, Rank.King].includes(card.rank)) return 10;
        return parseInt(card.rank);
    }

    private shouldSplit(card: Card, dealerValue: number): boolean {
        const cardValue = this.getCardValue(card);

        // Always split aces and 8s
        if (cardValue === 11 || cardValue === 8) return true;

        // Split other pairs against weak dealer (2-6)
        if ([2, 3, 6, 7, 9].includes(cardValue)) {
            return dealerValue >= 2 && dealerValue <= 6;
        }

        return false;
    }

    private shouldSurrender(playerValue: number, isSoft: boolean, dealerValue: number): boolean {
        if (isSoft) return false;

        // Surrender 16 vs dealer 9, 10, Ace
        if (playerValue === 16 && dealerValue >= 9) return true;

        // Surrender 15 vs dealer 10
        if (playerValue === 15 && dealerValue === 10) return true;

        return false;
    }

    private getSoftHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
        // Soft 19-21: Always stand
        if (playerValue >= 19) return Action.Stand;

        // Soft 18: Stand unless dealer shows 9, 10, or Ace
        if (playerValue === 18) {
            if (dealerValue >= 9) return Action.Hit;
            if (canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
            return Action.Stand;
        }

        // Soft 17: Double against dealer 3-6, otherwise hit
        if (playerValue === 17) {
            if (canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
            return Action.Hit;
        }

        // Soft 13-16: Double against dealer 4-6, otherwise hit
        if (playerValue >= 13 && playerValue <= 16) {
            if (canDouble && dealerValue >= 4 && dealerValue <= 6) return Action.Double;
            return Action.Hit;
        }

        return Action.Hit;
    }

    private getHardHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
        // 15 or higher: ALWAYS STAND (the key rule!)
        if (playerValue >= 15) return Action.Stand;

        // 13-14: Stand against dealer 2-6, otherwise hit
        if (playerValue >= 13 && playerValue <= 14) {
            return dealerValue >= 2 && dealerValue <= 6 ? Action.Stand : Action.Hit;
        }

        // 12: Stand against dealer 4-6, otherwise hit
        if (playerValue === 12) {
            return dealerValue >= 4 && dealerValue <= 6 ? Action.Stand : Action.Hit;
        }

        // 11: Always double
        if (playerValue === 11) {
            return canDouble ? Action.Double : Action.Hit;
        }

        // 10: Double against dealer 2-9
        if (playerValue === 10) {
            return canDouble && dealerValue <= 9 ? Action.Double : Action.Hit;
        }

        // 9: Double against dealer 3-6
        if (playerValue === 9) {
            return canDouble && dealerValue >= 3 && dealerValue <= 6 ? Action.Double : Action.Hit;
        }

        // 8 or less: Always hit
        return Action.Hit;
    }
}
