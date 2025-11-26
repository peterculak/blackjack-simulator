import { Card, Rank, Suit } from './types';

export class Deck {
    private cards: Card[] = [];
    private discards: Card[] = [];
    private numDecks: number;
    private penetration: number; // Percentage of deck to deal before reshuffling

    constructor(numDecks: number = 6, penetration: number = 0.75) {
        this.numDecks = numDecks;
        this.penetration = penetration;
        this.reset();
    }

    /**
     * Create a fresh shoe and shuffle
     */
    reset(): void {
        this.cards = [];
        this.discards = [];

        // Create multiple decks
        for (let d = 0; d < this.numDecks; d++) {
            for (const suit of Object.values(Suit)) {
                for (const rank of Object.values(Rank)) {
                    this.cards.push({ suit, rank });
                }
            }
        }

        this.shuffle();
    }

    /**
     * Fisher-Yates shuffle algorithm
     */
    shuffle(): void {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    /**
     * Draw a card from the deck
     */
    draw(): Card {
        if (this.needsReshuffle()) {
            this.reset();
        }

        const card = this.cards.pop();
        if (!card) {
            throw new Error('Deck is empty');
        }

        this.discards.push(card);
        return card;
    }

    /**
     * Check if we've reached the penetration point
     */
    needsReshuffle(): boolean {
        const totalCards = this.numDecks * 52;
        const cardsDealt = this.discards.length;
        return cardsDealt >= totalCards * this.penetration;
    }

    /**
     * Get the number of cards remaining in the shoe
     */
    cardsRemaining(): number {
        return this.cards.length;
    }

    /**
     * Get all discarded cards (for card counting)
     */
    getDiscards(): Card[] {
        return [...this.discards];
    }

    /**
     * Get the total number of decks
     */
    getNumDecks(): number {
        return this.numDecks;
    }

    /**
     * Calculate the number of decks remaining (for true count)
     */
    decksRemaining(): number {
        return this.cardsRemaining() / 52;
    }
}
