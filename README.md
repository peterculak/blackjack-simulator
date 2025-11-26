# Blackjack Simulator

A comprehensive TypeScript blackjack simulator for testing and analyzing different playing strategies through Monte Carlo simulation.

## Features

- **Complete Blackjack Rules**: Full implementation of standard blackjack rules including splitting, doubling, surrender, and insurance
- **Multiple Strategies**: 
  - **Basic Strategy**: Mathematically optimal play
  - **Hi-Lo Card Counting**: Running/true count with bet spreading and playing deviations
  - **Kelly Criterion**: Optimal bet sizing based on player edge
  - **Wonging**: Back-counting strategy (only play when count is favorable)
  - **Conservative**: Never-bust strategy (stand on hard 12+)
  - **Stand on 15+**: Always stand on hard 15 or higher
  - **Stand on 16+**: Always stand on hard 16 or higher
  - **Stand on 17+**: Mimic dealer behavior (stand on hard 17+)
  - **Enhanced Stand on 16+**: Stand on 16+ except vs dealer 7
- **Monte Carlo Simulation**: Run thousands or millions of hands to analyze strategy performance
- **Detailed Statistics**: Track wins, losses, ROI, expected value, standard deviation, and bankroll trajectory
- **Configurable Rules**: Adjust number of decks, dealer rules, payouts, and more

## Installation

```bash
npm install
```

## Usage

### Quick Start - Run Strategies

The easiest way to run each strategy is using the pre-configured npm scripts:

```bash
# Basic Strategy (optimal play, flat betting)
npm run strategy:basic

# Card Counting (Hi-Lo with 1-8 bet spread)
npm run strategy:counting

# Kelly Criterion (optimal bet sizing based on edge)
npm run strategy:kelly

# Wonging (back-counting, only play when count is favorable)
npm run strategy:wonging

# Conservative Strategy (never bust, stand on hard 12+)
npm run strategy:conservative

# Stand on 15+ Strategy (always stand on hard 15 or higher)
npm run strategy:stand15

# Stand on 16+ Strategy (always stand on hard 16 or higher)
npm run strategy:stand16

# Stand on 17+ Strategy (mimic dealer, stand on hard 17+)
npm run strategy:stand17

# Enhanced Stand on 16+ (stand on 16+ except vs dealer 7)
npm run strategy:enhanced-stand16
```

Each script runs **100,000 hands** with a **$10,000 bankroll** and **$10 base bet** by default.

### Custom Configuration

You can also run with custom parameters:

```bash
npm start -- --strategy <type> [OPTIONS]

AVAILABLE STRATEGIES:
  basic              - Mathematically optimal play
  counting           - Hi-Lo card counting with bet spreading
  kelly              - Kelly Criterion bet sizing with counting
  wonging            - Back-counting (only play favorable counts)
  conservative       - Never-bust strategy (stand on hard 12+)
  stand15            - Always stand on hard 15+
  stand16            - Always stand on hard 16+
  stand17            - Always stand on hard 17+ (like dealer)
  enhanced-stand16   - Stand on 16+ except vs dealer 7

OPTIONS:
  -s, --strategy <type>        Strategy to use (see above)
  -h, --hands <number>         Number of hands to simulate (default: 10000)
  -d, --decks <number>         Number of decks in shoe (default: 6)
  -b, --bankroll <number>      Starting bankroll (default: 10000)
  --bet <number>               Base bet amount (default: 10)
  --spread <number>            Bet spread for counting (default: 8)
  --kelly-fraction <number>    Kelly fraction (default: 0.5)
  --dealer-hits-soft-17        Dealer hits on soft 17
  --blackjack-payout <number>  Blackjack payout (1.5 for 3:2, 1.2 for 6:5)
  --help                       Show help message
```

### Example Scenarios


**Test unfavorable casino rules:**
```bash
npm start -- --dealer-hits-soft-17 --blackjack-payout 1.2 --hands 50000
```

**High stakes card counting:**
```bash
npm start -- --strategy counting --bankroll 50000 --bet 100 --spread 12 --hands 10000
```

**Single deck game:**
```bash
npm start -- --decks 1 --hands 25000
```

## Understanding the Output

The simulator provides comprehensive statistics:

- **Hands Played**: Total number of hands simulated
- **Win/Loss/Push**: Breakdown of hand outcomes with percentages
- **Blackjacks**: Natural 21s (paid at 3:2 or 6:5)
- **Total Wagered**: Sum of all bets placed
- **Net Profit**: Total profit or loss
- **ROI**: Return on investment as a percentage
- **Expected Value**: Average profit per hand
- **Standard Deviation**: Measure of variance in results
- **True Count Distribution**: (Card counting only) Shows how often each count occurs

## Strategy Performance Comparison

Results from 100,000 hand simulations with recommended bankroll settings:

| Strategy | Bankroll | Bet Spread | Hands Completed | Final Bankroll | Net Profit | ROI | Loss/Hand | Outcome |
|----------|----------|------------|-----------------|----------------|------------|-----|-----------|---------|
| **Stand on 17+** | $50,000 | Flat | 100,000 | $39,840 | -$10,160 | -0.96% | -$0.10 | ✅ Survived |
| **Stand on 16+** | $50,000 | Flat | 100,000 | $36,325 | -$13,675 | -1.28% | -$0.14 | ✅ Survived |
| **Basic** | $50,000 | Flat | 100,000 | $29,380 | -$20,620 | -1.84% | -$0.21 | ✅ Survived |
| **Stand on 15+** | $50,000 | Flat | 100,000 | $21,650 | -$28,350 | -2.55% | -$0.28 | ✅ Survived |
| **Enhanced Stand 16+** | $50,000 | Flat | 100,000 | $25,965 | -$24,035 | -2.15% | -$0.24 | ✅ Survived |
| **Wonging** | $100,000 | 1-20 | 100,000 | $65,685 | -$34,315 | -2.38% | -$0.34 | ✅ Survived |
| **Counting (1-12)** | $100,000 | 1-12 | 100,000 | $18,325 | -$81,675 | -2.92% | -$0.82 | ⚠️ Heavy Loss |
| **Kelly Criterion** | $100,000 | Dynamic | 94,983 | $0 | -$100,005 | -1.07% | -$1.05 | ❌ Bankrupt |
| **Conservative** | $50,000 | Flat | 92,237 | $0 | -$50,005 | -5.13% | -$0.54 | ❌ Bankrupt |

**Key Findings:**
- **Stand on 17+** performed best with lowest loss per hand (-$0.10)
- **Basic Strategy** is a solid choice with -$0.21 per hand
- **Card Counting** strategies require very large bankrolls due to high variance
- **Conservative** strategy has the worst performance (never-bust is too passive)
- **Kelly Criterion** went bankrupt due to aggressive bet sizing based on count

### Expected Results

**Basic Strategy** (6 decks, dealer stands on soft 17, 3:2 blackjack):
- Expected ROI: -0.4% to -0.6%
- This represents the house edge with optimal play

**Card Counting** (Hi-Lo with 1-8 spread):
- Expected ROI: +0.5% to +1.5%
- Positive expected value with proper bet sizing
- Higher variance than basic strategy

## Creating Custom Strategies

You can create your own strategies by implementing the `Strategy` interface:

```typescript
import { Strategy } from './game';
import { Hand, Card, Action } from './types';

export class MyCustomStrategy implements Strategy {
  getAction(
    playerHand: Hand,
    dealerUpCard: Card,
    canDouble: boolean,
    canSplit: boolean,
    canSurrender: boolean
  ): Action {
    // Your decision logic here
    return Action.Hit;
  }

  getBet(minBet: number, maxBet: number, bankroll: number): number {
    // Your betting logic here
    return minBet;
  }

  observeCard?(card: Card): void {
    // Optional: track cards for counting
  }

  onShuffle?(): void {
    // Optional: reset when deck is shuffled
  }
}
```

## Game Rules

The simulator implements standard blackjack rules:

- Dealer stands on soft 17 (configurable)
- Blackjack pays 3:2 (configurable to 6:5)
- Double after split allowed
- Surrender allowed
- Up to 3 splits per hand
- Insurance available (not recommended by basic strategy)
- 75% deck penetration before reshuffle

## Strategy Details

### Basic Strategy

Implements the mathematically optimal play for every hand based on:
- Hard totals (no ace or ace counted as 1)
- Soft totals (ace counted as 11)
- Pair splitting
- Surrender decisions

This strategy minimizes the house edge to around 0.5%.

### Hi-Lo Card Counting

Tracks the ratio of high to low cards remaining:
- **Running Count**: +1 for 2-6, 0 for 7-9, -1 for 10-A
- **True Count**: Running count divided by decks remaining
- **Bet Sizing**: Increases bet when count is positive (player advantage)
- **Playing Deviations**: Adjusts basic strategy based on count

Common deviations included:
- Stand on 16 vs 10 at true count 0+
- Stand on 15 vs 10 at true count +4
- Stand on 12 vs 3 at true count +2
- Double 10 vs 10 at true count +4
- And more...

## Performance

The simulator can run:
- ~10,000 hands per second
- 1 million hands in about 2 minutes

## License

MIT
