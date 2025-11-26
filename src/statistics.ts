import { GameResult } from './types';

export interface SimulationStats {
    handsPlayed: number;
    wins: number;
    losses: number;
    pushes: number;
    blackjacks: number;
    surrenders: number;
    totalWagered: number;
    netProfit: number;
    roi: number; // Return on investment as percentage
    expectedValue: number; // Average profit per hand
    standardDeviation: number;
    bankrollHistory: number[];
    countDistribution?: Map<number, number>; // For card counting strategies
}

export class Statistics {
    private handsPlayed: number = 0;
    private wins: number = 0;
    private losses: number = 0;
    private pushes: number = 0;
    private blackjacks: number = 0;
    private surrenders: number = 0;
    private totalWagered: number = 0;
    private netProfit: number = 0;
    private handResults: number[] = []; // Profit/loss for each hand
    private bankrollHistory: number[] = [];
    private countDistribution: Map<number, number> = new Map();

    recordHand(results: { result: GameResult; payout: number }[], trueCount?: number): void {
        let handProfit = 0;
        let handWager = 0;

        for (const { result, payout } of results) {
            handWager += Math.abs(payout);
            handProfit += payout;

            switch (result) {
                case GameResult.Win:
                    this.wins++;
                    break;
                case GameResult.Loss:
                    this.losses++;
                    break;
                case GameResult.Push:
                    this.pushes++;
                    break;
                case GameResult.Blackjack:
                    this.blackjacks++;
                    this.wins++;
                    break;
                case GameResult.Surrender:
                    this.surrenders++;
                    this.losses++;
                    break;
            }
        }

        this.handsPlayed++;
        this.totalWagered += handWager;
        this.netProfit += handProfit;
        this.handResults.push(handProfit);

        // Track count distribution if provided
        if (trueCount !== undefined) {
            const count = this.countDistribution.get(trueCount) || 0;
            this.countDistribution.set(trueCount, count + 1);
        }
    }

    recordBankroll(bankroll: number): void {
        this.bankrollHistory.push(bankroll);
    }

    getStats(): SimulationStats {
        const roi = this.totalWagered > 0 ? (this.netProfit / this.totalWagered) * 100 : 0;
        const expectedValue = this.handsPlayed > 0 ? this.netProfit / this.handsPlayed : 0;
        const standardDeviation = this.calculateStandardDeviation();

        return {
            handsPlayed: this.handsPlayed,
            wins: this.wins,
            losses: this.losses,
            pushes: this.pushes,
            blackjacks: this.blackjacks,
            surrenders: this.surrenders,
            totalWagered: this.totalWagered,
            netProfit: this.netProfit,
            roi,
            expectedValue,
            standardDeviation,
            bankrollHistory: this.bankrollHistory,
            countDistribution: this.countDistribution.size > 0 ? this.countDistribution : undefined
        };
    }

    private calculateStandardDeviation(): number {
        if (this.handResults.length === 0) return 0;

        const mean = this.netProfit / this.handResults.length;
        const squaredDiffs = this.handResults.map(result => Math.pow(result - mean, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / this.handResults.length;

        return Math.sqrt(variance);
    }

    printSummary(): void {
        const stats = this.getStats();

        console.log('\n' + '='.repeat(60));
        console.log('SIMULATION RESULTS');
        console.log('='.repeat(60));
        console.log(`Hands Played:     ${stats.handsPlayed.toLocaleString()}`);
        console.log(`Wins:             ${stats.wins.toLocaleString()} (${((stats.wins / stats.handsPlayed) * 100).toFixed(2)}%)`);
        console.log(`Losses:           ${stats.losses.toLocaleString()} (${((stats.losses / stats.handsPlayed) * 100).toFixed(2)}%)`);
        console.log(`Pushes:           ${stats.pushes.toLocaleString()} (${((stats.pushes / stats.handsPlayed) * 100).toFixed(2)}%)`);
        console.log(`Blackjacks:       ${stats.blackjacks.toLocaleString()} (${((stats.blackjacks / stats.handsPlayed) * 100).toFixed(2)}%)`);
        if (stats.surrenders > 0) {
            console.log(`Surrenders:       ${stats.surrenders.toLocaleString()}`);
        }
        console.log('-'.repeat(60));
        console.log(`Total Wagered:    $${stats.totalWagered.toLocaleString()}`);
        console.log(`Net Profit:       $${stats.netProfit.toLocaleString()}`);
        console.log(`ROI:              ${stats.roi.toFixed(3)}%`);
        console.log(`Expected Value:   $${stats.expectedValue.toFixed(2)} per hand`);
        console.log(`Std Deviation:    $${stats.standardDeviation.toFixed(2)}`);
        console.log('-'.repeat(60));
        console.log(`Starting Bankroll: $${stats.bankrollHistory[0]?.toLocaleString() || 0}`);
        console.log(`Ending Bankroll:   $${stats.bankrollHistory[stats.bankrollHistory.length - 1]?.toLocaleString() || 0}`);

        if (stats.countDistribution) {
            console.log('\n' + '='.repeat(60));
            console.log('TRUE COUNT DISTRIBUTION');
            console.log('='.repeat(60));

            const sortedCounts = Array.from(stats.countDistribution.entries()).sort((a, b) => a[0] - b[0]);
            for (const [count, frequency] of sortedCounts) {
                const percentage = ((frequency / stats.handsPlayed) * 100).toFixed(2);
                const bar = '█'.repeat(Math.floor(frequency / stats.handsPlayed * 50));
                console.log(`${count.toString().padStart(3)}: ${bar} ${percentage}%`);
            }
        }

        console.log('='.repeat(60) + '\n');
    }
}
