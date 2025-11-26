import { BlackjackGame, Strategy } from './game';
import { GameConfig } from './config';
import { Statistics } from './statistics';
import { CardCountingStrategy } from './strategy/cardCounting';

export interface SimulatorOptions {
    config: GameConfig;
    strategy: Strategy;
    numHands: number;
    initialBankroll: number;
    recordInterval?: number; // Record bankroll every N hands
}

export class Simulator {
    private game: BlackjackGame;
    private strategy: Strategy;
    private stats: Statistics;
    private options: SimulatorOptions;

    constructor(options: SimulatorOptions) {
        this.options = options;
        this.game = new BlackjackGame(options.config);
        this.strategy = options.strategy;
        this.stats = new Statistics();
    }

    /**
     * Run the simulation for the specified number of hands
     */
    run(): Statistics {
        let bankroll = this.options.initialBankroll;
        const recordInterval = this.options.recordInterval || 100;

        console.log(`Starting simulation: ${this.options.numHands.toLocaleString()} hands`);
        console.log(`Initial bankroll: $${bankroll.toLocaleString()}`);
        console.log(`Strategy: ${this.strategy.constructor.name}`);
        console.log('');

        // Record initial bankroll
        this.stats.recordBankroll(bankroll);

        for (let i = 0; i < this.options.numHands; i++) {
            // Update decks remaining for card counting strategies
            if (this.strategy instanceof CardCountingStrategy) {
                const decksRemaining = this.game.getDeck().decksRemaining();
                this.strategy.setDecksRemaining(decksRemaining);
            }

            // Play a hand
            const results = this.game.playHand(this.strategy, bankroll);

            // Calculate net result
            let handProfit = 0;
            for (const result of results) {
                handProfit += result.payout;
            }

            bankroll += handProfit;

            // Get true count if using card counting
            let trueCount: number | undefined;
            if (this.strategy instanceof CardCountingStrategy) {
                trueCount = this.strategy.getTrueCount();
            }

            // Record statistics
            this.stats.recordHand(results, trueCount);

            // Record bankroll at intervals
            if ((i + 1) % recordInterval === 0) {
                this.stats.recordBankroll(bankroll);

                // Progress indicator
                const progress = ((i + 1) / this.options.numHands * 100).toFixed(1);
                process.stdout.write(`\rProgress: ${progress}% (${(i + 1).toLocaleString()} / ${this.options.numHands.toLocaleString()} hands)`);
            }

            // Check for bankruptcy
            if (bankroll <= 0) {
                console.log(`\n\nBankruptcy after ${i + 1} hands!`);
                break;
            }
        }

        // Record final bankroll
        this.stats.recordBankroll(bankroll);

        console.log('\n');
        return this.stats;
    }

    getStats(): Statistics {
        return this.stats;
    }
}
