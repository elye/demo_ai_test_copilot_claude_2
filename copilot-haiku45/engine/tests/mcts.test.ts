import { describe, it, expect } from 'vitest';
import { testStrategy } from './test-utils';
import { MCTSStrategy } from '../strategies/mcts';

testStrategy(MCTSStrategy, 'MCTS');
