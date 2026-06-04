import { describe, it, expect } from 'vitest';
import { testStrategy } from './test-utils';
import { IterativeDeepeningStrategy } from '../strategies/iterative-deepening';

testStrategy(IterativeDeepeningStrategy, 'Iterative Deepening');
