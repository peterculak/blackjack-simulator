import { Strategy } from '../game';
import { Hand, Card, Action, Rank } from '../types';

/**
 * Mathematically optimal basic strategy for blackjack
 * Based on computer simulations of millions of hands
 */
export class BasicStrategy implements Strategy {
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

        // Check for pair splitting
        if (canSplit && playerHand.isPair()) {
            if (this.shouldSplit(playerHand.cards[0], dealerValue)) {
                return Action.Split;
            }
        }

        // Check for surrender
        if (canSurrender && this.shouldSurrender(playerValue, isSoft, dealerValue)) {
            return Action.Surrender;
        }

        // Soft hands (hands with an ace counted as 11)
        if (isSoft) {
            return this.getSoftHandAction(playerValue, dealerValue, canDouble);
        }

        // Hard hands
        return this.getHardHandAction(playerValue, dealerValue, canDouble);
    }

    getBet(minBet: number, maxBet: number, bankroll: number): number {
        // Flat betting - always bet the same amount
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

    private shouldSurrender(playerValue: number, isSoft: boolean, dealerValue: number): boolean {
        // Only surrender hard hands
        if (isSoft) return false;

        // Surrender 16 against dealer 9, 10, or Ace
        if (playerValue === 16 && dealerValue >= 9) return true;

        // Surrender 15 against dealer 10
        if (playerValue === 15 && dealerValue === 10) return true;

        return false;
    }

    private getSoftHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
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
            return Action.Hit;
        }

        // Soft 12 or less
        return Action.Hit;
    }

    private getHardHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
        // 17 or higher: Always stand
        if (playerValue >= 17) return Action.Stand;

        // 13-16: Stand against dealer 2-6, otherwise hit
        if (playerValue >= 13 && playerValue <= 16) {
            return dealerValue >= 2 && dealerValue <= 6 ? Action.Stand : Action.Hit;
        }

        // 12: Stand against dealer 4-6, otherwise hit
        if (playerValue === 12) {
            return dealerValue >= 4 && dealerValue <= 6 ? Action.Stand : Action.Hit;
        }

        // 11: Always double if possible, otherwise hit
        if (playerValue === 11) {
            return canDouble ? Action.Double : Action.Hit;
        }

        // 10: Double against dealer 2-9, otherwise hit
        if (playerValue === 10) {
            return canDouble && dealerValue <= 9 ? Action.Double : Action.Hit;
        }

        // 9: Double against dealer 3-6, otherwise hit
        if (playerValue === 9) {
            return canDouble && dealerValue >= 3 && dealerValue <= 6 ? Action.Double : Action.Hit;
        }

        // 8 or less: Always hit
        return Action.Hit;
    }
}
