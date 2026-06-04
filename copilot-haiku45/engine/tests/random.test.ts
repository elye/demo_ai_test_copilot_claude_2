import { describe, it, expect } from 'vitest';
import { testStrategy } from './test-utils';
import { RandomStrategy } from '../strategies/random';

testStrategy(RandomStrategy, 'Random');
