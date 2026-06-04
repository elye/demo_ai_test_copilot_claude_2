import { describe, it, expect } from 'vitest';
import { testStrategy } from './test-utils';
import { AlphaBetaStrategy } from '../strategies/alpha-beta';

testStrategy(AlphaBetaStrategy, 'Alpha-Beta');
