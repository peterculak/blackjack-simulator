import { Strategy } from '../game';
import { Hand, Card, Action, Rank } from '../types';

/**
 * Stand on 17+ Strategy
 * Always stand on hard 17 or higher (standard dealer rule)
 */
export class StandOn17Strategy implements Strategy {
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

        if (canSurrender && !isSoft && playerValue === 16 && dealerValue >= 9) {
            return Action.Surrender;
        }

        if (canSplit && playerHand.isPair()) {
            const cardValue = this.getCardValue(playerHand.cards[0]);
            if (cardValue === 11 || cardValue === 8) return Action.Split;
        }

        if (isSoft) {
            return this.getSoftHandAction(playerValue, dealerValue, canDouble);
        }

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

    private getSoftHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
        if (playerValue >= 19) return Action.Stand;
        if (playerValue === 18) {
            if (dealerValue >= 9) return Action.Hit;
            if (canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
            return Action.Stand;
        }
        if (playerValue === 17 && canDouble && dealerValue >= 3 && dealerValue <= 6) return Action.Double;
        if (playerValue >= 13 && playerValue <= 16 && canDouble && dealerValue >= 4 && dealerValue <= 6) return Action.Double;
        return Action.Hit;
    }

    private getHardHandAction(playerValue: number, dealerValue: number, canDouble: boolean): Action {
        if (playerValue >= 17) return Action.Stand; // Key rule: stand on 17+ (like dealer)
        if (playerValue === 16) return dealerValue >= 2 && dealerValue <= 6 ? Action.Stand : Action.Hit;
        if (playerValue >= 13 && playerValue <= 15) return dealerValue >= 2 && dealerValue <= 6 ? Action.Stand : Action.Hit;
        if (playerValue === 12) return dealerValue >= 4 && dealerValue <= 6 ? Action.Stand : Action.Hit;
        if (playerValue === 11) return canDouble ? Action.Double : Action.Hit;
        if (playerValue === 10) return canDouble && dealerValue <= 9 ? Action.Double : Action.Hit;
        if (playerValue === 9) return canDouble && dealerValue >= 3 && dealerValue <= 6 ? Action.Double : Action.Hit;
        return Action.Hit;
    }
}
