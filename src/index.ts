#!/usr/bin/env node

import { Simulator } from './simulator';
import { BasicStrategy } from './strategy/basicStrategy';
import { CardCountingStrategy } from './strategy/cardCounting';
import { KellyCountingStrategy } from './strategy/kellyCountingStrategy';
import { WongingStrategy } from './strategy/wongingStrategy';
import { ConservativeStrategy } from './strategy/conservativeStrategy';
import { StandOn15Strategy } from './strategy/standOn15Strategy';
import { StandOn16Strategy } from './strategy/standOn16Strategy';
import { StandOn17Strategy } from './strategy/standOn17Strategy';
import { EnhancedStand16Strategy } from './strategy/enhancedStand16Strategy';
import { DEFAULT_CONFIG, GameConfig } from './config';

interface CLIOptions {
    strategy: 'basic' | 'counting' | 'kelly' | 'wonging' | 'conservative' | 'stand15' | 'stand16' | 'stand17' | 'enhanced-stand16';
    hands: number;
    decks: number;
    bankroll: number;
    baseBet: number;
    spread?: number;
    kellyFraction?: number;
    dealerHitsSoft17?: boolean;
    blackjackPayout?: number;
}

function parseArgs(): CLIOptions {
    const args = process.argv.slice(2);
    const options: CLIOptions = {
        strategy: 'basic',
        hands: 10000,
        decks: 6,
        bankroll: 10000,
        baseBet: 10
    };

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        const nextArg = args[i + 1];

        switch (arg) {
            case '--strategy':
            case '-s':
                if (nextArg === 'basic' || nextArg === 'counting' || nextArg === 'kelly' || nextArg === 'wonging' || nextArg === 'conservative' || nextArg === 'stand15' || nextArg === 'stand16' || nextArg === 'stand17' || nextArg === 'enhanced-stand16') {
                    options.strategy = nextArg;
                }
                i++;
                break;
            case '--hands':
            case '-h':
                options.hands = parseInt(nextArg);
                i++;
                break;
            case '--decks':
            case '-d':
                options.decks = parseInt(nextArg);
                i++;
                break;
            case '--bankroll':
            case '-b':
                options.bankroll = parseInt(nextArg);
                i++;
                break;
            case '--bet':
                options.baseBet = parseInt(nextArg);
                i++;
                break;
            case '--spread':
                options.spread = parseInt(nextArg);
                i++;
                break;
            case '--kelly-fraction':
                options.kellyFraction = parseFloat(nextArg);
                i++;
                break;
            case '--dealer-hits-soft-17':
                options.dealerHitsSoft17 = true;
                break;
            case '--blackjack-payout':
                options.blackjackPayout = parseFloat(nextArg);
                i++;
                break;
            case '--help':
                printHelp();
                process.exit(0);
        }
    }

    return options;
}

function printHelp(): void {
    console.log(`
Blackjack Simulator - Test and analyze blackjack strategies

USAGE:
  npm start -- [OPTIONS]

OPTIONS:
  -s, --strategy <type>        Strategy: 'basic', 'counting', 'kelly', 'wonging', 'conservative', 'stand15', 'stand16', 'stand17', or 'enhanced-stand16'
  -h, --hands <number>         Number of hands to simulate (default: 10000)
  -d, --decks <number>         Number of decks in shoe (default: 6)
  -b, --bankroll <number>      Starting bankroll (default: 10000)
  --bet <number>               Base bet amount (default: 10)
  --spread <number>            Bet spread multiplier for counting (default: 8)
  --kelly-fraction <number>    Kelly fraction for kelly strategy (default: 0.5)
  --dealer-hits-soft-17        Dealer hits on soft 17 (default: stands)
  --blackjack-payout <number>  Blackjack payout multiplier (default: 1.5 for 3:2)
  --help                       Show this help message

EXAMPLES:
  # Run 10,000 hands with basic strategy
  npm start -- --strategy basic --hands 10000

  # Run 100,000 hands with card counting
  npm start -- --strategy counting --hands 100000 --spread 12

  # Run with Kelly Criterion betting (optimal bet sizing)
  npm start -- --strategy kelly --hands 100000 --bankroll 50000 --kelly-fraction 0.5

  # Run with Wonging (back-counting, only play favorable counts)
  npm start -- --strategy wonging --hands 100000 --bankroll 50000

  # Run with Conservative strategy (never-bust, risk-averse)
  npm start -- --strategy conservative --hands 100000 --bankroll 10000

  # Run with Stand on 15+ strategy
  npm start -- --strategy stand15 --hands 100000 --bankroll 50000

  # Simulate unfavorable rules (dealer hits soft 17, 6:5 blackjack)
  npm start -- --dealer-hits-soft-17 --blackjack-payout 1.2

  # High stakes simulation
  npm start -- --bankroll 50000 --bet 100 --hands 5000
`);
}

function main(): void {
    const options = parseArgs();

    // Create game configuration
    const config: GameConfig = {
        ...DEFAULT_CONFIG,
        numDecks: options.decks,
        dealerHitsSoft17: options.dealerHitsSoft17 || DEFAULT_CONFIG.dealerHitsSoft17,
        blackjackPayout: options.blackjackPayout || DEFAULT_CONFIG.blackjackPayout
    };

    // Create strategy
    let strategy;
    if (options.strategy === 'counting') {
        const spread = options.spread || 8;
        strategy = new CardCountingStrategy(options.baseBet, spread);
        console.log(`Using Hi-Lo card counting with 1-${spread} bet spread`);
    } else if (options.strategy === 'kelly') {
        const kellyFraction = options.kellyFraction || 0.5;
        strategy = new KellyCountingStrategy(kellyFraction, options.baseBet);
        console.log(`Using Kelly Criterion betting (${kellyFraction} Kelly) with card counting`);
    } else if (options.strategy === 'wonging') {
        strategy = new WongingStrategy(2, 1, options.baseBet, options.baseBet * 20);
        console.log('Using Wonging strategy (back-counting, only play when TC >= +2)');
    } else if (options.strategy === 'conservative') {
        strategy = new ConservativeStrategy(options.baseBet);
        console.log('Using Conservative strategy (never-bust, stand on hard 12+)');
    } else if (options.strategy === 'stand15') {
        strategy = new StandOn15Strategy(options.baseBet);
        console.log('Using Stand on 15+ strategy (always stand on hard 15+)');
    } else if (options.strategy === 'stand16') {
        strategy = new StandOn16Strategy(options.baseBet);
        console.log('Using Stand on 16+ strategy (always stand on hard 16+)');
    } else if (options.strategy === 'stand17') {
        strategy = new StandOn17Strategy(options.baseBet);
        console.log('Using Stand on 17+ strategy (always stand on hard 17+, like dealer)');
    } else if (options.strategy === 'enhanced-stand16') {
        strategy = new EnhancedStand16Strategy(options.baseBet);
        console.log('Using Enhanced Stand on 16+ strategy (stand on 16+ except vs dealer 7)');
    } else {
        strategy = new BasicStrategy(options.baseBet);
        console.log('Using basic strategy with flat betting');
    }

    // Print configuration
    console.log('\nGame Configuration:');
    console.log(`  Decks: ${config.numDecks}`);
    console.log(`  Penetration: ${(config.penetration * 100).toFixed(0)}%`);
    console.log(`  Dealer hits soft 17: ${config.dealerHitsSoft17 ? 'Yes' : 'No'}`);
    console.log(`  Blackjack payout: ${config.blackjackPayout}:1 (${config.blackjackPayout === 1.5 ? '3:2' : '6:5'})`);
    console.log(`  Double after split: ${config.doubleAfterSplit ? 'Yes' : 'No'}`);
    console.log(`  Surrender allowed: ${config.surrenderAllowed ? 'Yes' : 'No'}`);
    console.log('');

    // Create and run simulator
    const simulator = new Simulator({
        config,
        strategy,
        numHands: options.hands,
        initialBankroll: options.bankroll,
        recordInterval: Math.max(100, Math.floor(options.hands / 100))
    });

    const stats = simulator.run();
    stats.printSummary();
}

// Run the simulator
main();
