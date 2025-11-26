export enum Suit {
    Hearts = '♥',
    Diamonds = '♦',
    Clubs = '♣',
    Spades = '♠'
}

export enum Rank {
    Ace = 'A',
    Two = '2',
    Three = '3',
    Four = '4',
    Five = '5',
    Six = '6',
    Seven = '7',
    Eight = '8',
    Nine = '9',
    Ten = '10',
    Jack = 'J',
    Queen = 'Q',
    King = 'K'
}

export interface Card {
    suit: Suit;
    rank: Rank;
}

export enum Action {
    Hit = 'HIT',
    Stand = 'STAND',
    Double = 'DOUBLE',
    Split = 'SPLIT',
    Surrender = 'SURRENDER'
}

export enum GameResult {
    Win = 'WIN',
    Loss = 'LOSS',
    Push = 'PUSH',
    Blackjack = 'BLACKJACK',
    Surrender = 'SURRENDER'
}

export class Hand {
    cards: Card[] = [];
    bet: number = 0;
    isDoubled: boolean = false;
    isSplit: boolean = false;

    constructor(cards: Card[] = [], bet: number = 0) {
        this.cards = cards;
        this.bet = bet;
    }

    addCard(card: Card): void {
        this.cards.push(card);
    }

    /**
     * Get the value of the hand, accounting for soft aces
     * Returns [value, isSoft]
     */
    getValue(): [number, boolean] {
        let value = 0;
        let aces = 0;

        for (const card of this.cards) {
            if (card.rank === Rank.Ace) {
                aces++;
                value += 11;
            } else if ([Rank.Jack, Rank.Queen, Rank.King].includes(card.rank)) {
                value += 10;
            } else {
                value += parseInt(card.rank);
            }
        }

        // Convert aces from 11 to 1 if needed
        while (value > 21 && aces > 0) {
            value -= 10;
            aces--;
        }

        const isSoft = aces > 0 && value <= 21;
        return [value, isSoft];
    }

    getValueNumber(): number {
        return this.getValue()[0];
    }

    isSoftHand(): boolean {
        return this.getValue()[1];
    }

    isBlackjack(): boolean {
        return this.cards.length === 2 && this.getValueNumber() === 21;
    }

    isBusted(): boolean {
        return this.getValueNumber() > 21;
    }

    isPair(): boolean {
        if (this.cards.length !== 2) return false;
        const [card1, card2] = this.cards;

        // For splitting purposes, treat all 10-value cards as pairs
        const getValue = (card: Card): number => {
            if (card.rank === Rank.Ace) return 1;
            if ([Rank.Jack, Rank.Queen, Rank.King, Rank.Ten].includes(card.rank)) return 10;
            return parseInt(card.rank);
        };

        return getValue(card1) === getValue(card2);
    }

    toString(): string {
        const cardStr = this.cards.map(c => `${c.rank}${c.suit}`).join(' ');
        const [value, isSoft] = this.getValue();
        return `${cardStr} (${isSoft ? 'soft ' : ''}${value})`;
    }

    clone(): Hand {
        const hand = new Hand([], this.bet);
        hand.cards = [...this.cards];
        hand.isDoubled = this.isDoubled;
        hand.isSplit = this.isSplit;
        return hand;
    }
}

export interface HandResult {
    hand: Hand;
    result: GameResult;
    payout: number;
}
