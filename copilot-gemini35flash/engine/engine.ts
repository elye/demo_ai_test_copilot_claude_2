import { BoardState, PlayerColor, GameState, Move } from './types';
import { createInitialBoard, findLegalMoves, applyMove, checkWinner, getMoveNotation } from './board';
import { Strategy } from './strategy';

export interface GameEngineOptions {
  strategyRed: Strategy;
  strategyBlack: Strategy;
  maxMoves?: number;
  onMove?: (gameState: GameState, lastMove: Move, notation: string) => void;
}

export class CheckersGameEngine {
  private state: GameState;
  private strategyRed: Strategy;
  private strategyBlack: Strategy;
  private maxMoves: number;
  private onMoveCallback?: (gameState: GameState, lastMove: Move, notation: string) => void;

  constructor(options: GameEngineOptions) {
    this.strategyRed = options.strategyRed;
    this.strategyBlack = options.strategyBlack;
    this.maxMoves = options.maxMoves || 150;
    this.onMoveCallback = options.onMove;

    this.state = {
      board: createInitialBoard(),
      turn: 'RED', // RED always starts in our standard checkers configuration
      winner: null,
      moveHistory: [],
      drawCounter: 0
    };
  }

  public getGameState(): GameState {
    return this.state;
  }

  // Play a single turn
  public async playTurn(): Promise<GameState> {
    if (this.state.winner !== null) {
      return this.state;
    }

    const currentTurn = this.state.turn;
    const activeStrategy = currentTurn === 'RED' ? this.strategyRed : this.strategyBlack;
    const legalMoves = findLegalMoves(this.state.board, currentTurn);

    if (legalMoves.length === 0) {
      this.state.winner = currentTurn === 'RED' ? 'BLACK' : 'RED';
      return this.state;
    }

    let chosenMove: Move;
    try {
      // Get the move from the strategy.
      // We pass a cloned copy of the board to make sure strategies cannot inadvertently modify our main board.
      chosenMove = await activeStrategy.getMove(
        this.state.board.map(r => [...r]), 
        currentTurn, 
        legalMoves
      );

      // Verify chosenMove is actually legal. If strategy picked an invalid move, pick the first legal move as fallback
      const moveIsLegal = legalMoves.some(m => 
        m.from.row === chosenMove.from.row && 
        m.from.col === chosenMove.from.col && 
        m.to.row === chosenMove.to.row && 
        m.to.col === chosenMove.to.col
      );

      if (!moveIsLegal) {
        console.warn(`Strategy '${activeStrategy.name}' returned illegal move. Falling back to first legal move.`);
        chosenMove = legalMoves[0];
      }
    } catch (e) {
      console.error(`Error executing strategy '${activeStrategy.name}':`, e);
      chosenMove = legalMoves[0];
    }

    // Apply the move
    const oldBoard = this.state.board;
    const newBoard = applyMove(oldBoard, chosenMove);
    const notation = getMoveNotation(chosenMove);

    // Update draw counter. In standard checkers, draw counter is incremented unless there's a pawn move or capture.
    // However, since it's hard/complex to track individual piece types without checking values, we can simplify:
    // If it's a jump, reset counter. If it's a pawn move, reset. If a piece was a KING before moving (not a pawn), increment.
    const movingPiece = oldBoard[chosenMove.from.row][chosenMove.from.col];
    const isPawnMove = movingPiece ? movingPiece.type === 'PAWN' : false;
    const isCapture = chosenMove.isJump;

    if (isCapture || isPawnMove) {
      this.state.drawCounter = 0;
    } else {
      this.state.drawCounter++;
    }

    this.state.board = newBoard;
    this.state.moveHistory.push({
      player: currentTurn,
      move: chosenMove,
      notation
    });

    // Check winner or draw
    const opponent = currentTurn === 'RED' ? 'BLACK' : 'RED';
    const hasOpponentWinner = checkWinner(newBoard, opponent);

    if (hasOpponentWinner) {
      this.state.winner = hasOpponentWinner;
    } else if (this.state.drawCounter >= 40) {
      // 40 consecutive non-pawn, non-capture moves -> DRAW
      this.state.winner = 'DRAW';
    } else if (this.state.moveHistory.length >= this.maxMoves) {
      this.state.winner = 'DRAW';
    } else {
      this.state.turn = opponent;
    }

    if (this.onMoveCallback) {
      this.onMoveCallback(this.state, chosenMove, notation);
    }

    return this.state;
  }

  // Play full game to completion
  public async playToCompletion(): Promise<GameState> {
    while (this.state.winner === null) {
      await this.playTurn();
    }
    return this.state;
  }
}
