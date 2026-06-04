import { describe, it, expect } from 'vitest';
import { testStrategy } from './test-utils';
import { HeuristicStrategy } from '../strategies/heuristic';

testStrategy(HeuristicStrategy, 'Heuristic');
