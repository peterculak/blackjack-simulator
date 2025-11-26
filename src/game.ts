import { Deck } from './deck';
import { Hand, Card, Action, GameResult, HandResult } from './types';
import { GameConfig } from './config';

export interface Strategy {
    /**
     * Decide what action to take given the current game state
     */
    getAction(
        playerHand: Hand,
        dealerUpCard: Card,
        canDouble: boolean,
        canSplit: boolean,
        canSurrender: boolean
    ): Action;

    /**
     * Determine the bet size for the next hand
     */
    getBet(minBet: number, maxBet: number, bankroll: number): number;

    /**
     * Notify the strategy of cards that have been dealt (for counting)
     */
    observeCard?(card: Card): void;

    /**
     * Notify the strategy that the deck has been shuffled
     */
    onShuffle?(): void;
}

export class BlackjackGame {
    private deck: Deck;
    private config: GameConfig;

    constructor(config: GameConfig) {
        this.config = config;
        this.deck = new Deck(config.numDecks, config.penetration);
    }

    /**
     * Play a complete hand of blackjack
     */
    playHand(strategy: Strategy, bankroll: number): HandResult[] {
        // Get bet from strategy
        const bet = strategy.getBet(this.config.minBet, this.config.maxBet, bankroll);

        // Check if deck needs reshuffling
        if (this.deck.needsReshuffle()) {
            this.deck.reset();
            if (strategy.onShuffle) {
                strategy.onShuffle();
            }
        }

        // Deal initial cards
        const playerHand = new Hand([], bet);
        const dealerHand = new Hand();

        playerHand.addCard(this.dealCard(strategy));
        dealerHand.addCard(this.dealCard(strategy));
        playerHand.addCard(this.dealCard(strategy));
        const dealerUpCard = this.dealCard(strategy);
        dealerHand.addCard(dealerUpCard);

        // Check for dealer blackjack
        if (dealerHand.isBlackjack()) {
            if (playerHand.isBlackjack()) {
                return [{ hand: playerHand, result: GameResult.Push, payout: 0 }];
            } else {
                return [{ hand: playerHand, result: GameResult.Loss, payout: -bet }];
            }
        }

        // Check for player blackjack
        if (playerHand.isBlackjack()) {
            return [{
                hand: playerHand,
                result: GameResult.Blackjack,
                payout: bet * this.config.blackjackPayout
            }];
        }

        // Play player hands (may split into multiple hands)
        const playerHands = this.playPlayerHands(playerHand, dealerUpCard, strategy);

        // Play dealer hand
        this.playDealerHand(dealerHand);

        // Determine results
        return playerHands.map(hand => this.determineResult(hand, dealerHand));
    }

    private dealCard(strategy: Strategy): Card {
        const card = this.deck.draw();
        if (strategy.observeCard) {
            strategy.observeCard(card);
        }
        return card;
    }

    private playPlayerHands(initialHand: Hand, dealerUpCard: Card, strategy: Strategy): Hand[] {
        const hands: Hand[] = [initialHand];
        const completedHands: Hand[] = [];

        while (hands.length > 0) {
            const hand = hands.shift()!;

            // Play this hand until stand or bust
            while (!hand.isBusted()) {
                const canDouble = hand.cards.length === 2 && !hand.isSplit;
                const canSplit = hand.isPair() &&
                    !hand.isSplit &&
                    completedHands.length + hands.length < this.config.maxSplits;
                const canSurrender = hand.cards.length === 2 &&
                    this.config.surrenderAllowed &&
                    completedHands.length === 0 &&
                    hands.length === 0;

                const action = strategy.getAction(hand, dealerUpCard, canDouble, canSplit, canSurrender);

                if (action === Action.Stand) {
                    break;
                } else if (action === Action.Hit) {
                    hand.addCard(this.dealCard(strategy));
                } else if (action === Action.Double && canDouble) {
                    hand.bet *= 2;
                    hand.isDoubled = true;
                    hand.addCard(this.dealCard(strategy));
                    break; // Can only hit once when doubling
                } else if (action === Action.Split && canSplit) {
                    // Create two new hands from the split
                    const hand1 = new Hand([hand.cards[0]], hand.bet);
                    const hand2 = new Hand([hand.cards[1]], hand.bet);
                    hand1.isSplit = true;
                    hand2.isSplit = true;

                    // Deal one card to each
                    hand1.addCard(this.dealCard(strategy));
                    hand2.addCard(this.dealCard(strategy));

                    // Add to hands to be played
                    hands.unshift(hand1, hand2);
                    continue; // Don't add original hand to completed
                } else if (action === Action.Surrender && canSurrender) {
                    completedHands.push(hand);
                    hand.bet = -hand.bet / 2; // Lose half the bet
                    break;
                } else {
                    // Invalid action, default to hit
                    hand.addCard(this.dealCard(strategy));
                }
            }

            completedHands.push(hand);
        }

        return completedHands;
    }

    private playDealerHand(dealerHand: Hand): void {
        // Dealer hits until 17 or busts
        while (dealerHand.getValueNumber() < 17) {
            dealerHand.addCard(this.deck.draw());
        }

        // Dealer hits soft 17 if configured
        if (this.config.dealerHitsSoft17) {
            while (dealerHand.getValueNumber() === 17 && dealerHand.isSoftHand()) {
                dealerHand.addCard(this.deck.draw());
            }
        }
    }

    private determineResult(playerHand: Hand, dealerHand: Hand): HandResult {
        // Check for surrender
        if (playerHand.bet < 0) {
            return {
                hand: playerHand,
                result: GameResult.Surrender,
                payout: playerHand.bet
            };
        }

        const playerValue = playerHand.getValueNumber();
        const dealerValue = dealerHand.getValueNumber();

        // Player busted
        if (playerHand.isBusted()) {
            return {
                hand: playerHand,
                result: GameResult.Loss,
                payout: -playerHand.bet
            };
        }

        // Dealer busted
        if (dealerHand.isBusted()) {
            return {
                hand: playerHand,
                result: GameResult.Win,
                payout: playerHand.bet
            };
        }

        // Compare values
        if (playerValue > dealerValue) {
            return {
                hand: playerHand,
                result: GameResult.Win,
                payout: playerHand.bet
            };
        } else if (playerValue < dealerValue) {
            return {
                hand: playerHand,
                result: GameResult.Loss,
                payout: -playerHand.bet
            };
        } else {
            return {
                hand: playerHand,
                result: GameResult.Push,
                payout: 0
            };
        }
    }

    getDeck(): Deck {
        return this.deck;
    }
}
