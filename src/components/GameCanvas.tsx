import React, { useEffect, useRef } from 'react';
import { GameEngine } from '../game/engine';
import type { Difficulty, HudSnapshot, InputState } from '../game/types';

interface GameCanvasProps {
  onEngineReady: (engine: GameEngine) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  initialHighScore: number;
  difficulty: Difficulty;
  scanlines: boolean;
  onTogglePauseShortcut: () => void;
  onRestartShortcut: () => void;
  onToggleMuteShortcut: () => void;
  externalInputRef: React.MutableRefObject<Partial<InputState>>;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  onEngineReady,
  onHudUpdate,
  initialHighScore,
  difficulty,
  scanlines,
  onTogglePauseShortcut,
  onRestartShortcut,
  onToggleMuteShortcut,
  externalInputRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const callbacksRef = useRef({
    onHudUpdate,
    onEngineReady,
    onTogglePauseShortcut,
    onRestartShortcut,
    onToggleMuteShortcut,
  });
  callbacksRef.current = {
    onHudUpdate,
    onEngineReady,
    onTogglePauseShortcut,
    onRestartShortcut,
    onToggleMuteShortcut,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(
      canvas,
      (snapshot) => callbacksRef.current.onHudUpdate(snapshot),
      initialHighScore,
    );
    engineRef.current = engine;
    callbacksRef.current.onEngineReady(engine);
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setDifficulty(difficulty);
  }, [difficulty]);

  useEffect(() => {
    const keyState: Partial<InputState> = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      attack: false,
    };

    const syncInput = () => {
      const ext = externalInputRef.current;
      engineRef.current?.setInput({
        left: Boolean(keyState.left || ext.left),
        right: Boolean(keyState.right || ext.right),
        up: Boolean(keyState.up || ext.up),
        down: Boolean(keyState.down || ext.down),
        jump: Boolean(keyState.jump || ext.jump),
        attack: Boolean(keyState.attack || ext.attack),
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const engine = engineRef.current;
      if (!engine) return;

      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (!e.repeat) callbacksRef.current.onTogglePauseShortcut();
        return;
      }
      if (code === 'KeyR' && !e.repeat) {
        if (engine.getState() === 'PLAYING' || engine.getState() === 'PAUSED' || engine.getState() === 'GAME_OVER') {
          callbacksRef.current.onRestartShortcut();
        }
        return;
      }
      if (code === 'KeyM' && !e.repeat) {
        callbacksRef.current.onToggleMuteShortcut();
        return;
      }

      if (code === 'Enter' && !e.repeat) {
        const st = engine.getState();
        if (st === 'TITLE_MENU') {
          engine.startNewGame(0);
          return;
        }
        if (st === 'ROUND_SUMMARY') {
          engine.nextStage();
          return;
        }
        if (st === 'GAME_OVER') {
          engine.restartStage();
          return;
        }
      }

      if (code === 'ArrowLeft' || code === 'KeyA') keyState.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') keyState.right = true;
      if (code === 'ArrowUp' || code === 'KeyW') {
        keyState.up = true;
        keyState.jump = true;
      }
      if (code === 'ArrowDown' || code === 'KeyS') keyState.down = true;
      if (code === 'Space' || code === 'KeyZ' || code === 'KeyK') keyState.jump = true;
      if (code === 'KeyX' || code === 'KeyJ' || code === 'ShiftLeft' || code === 'ShiftRight') {
        keyState.attack = true;
      }

      syncInput();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') keyState.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') keyState.right = false;
      if (code === 'ArrowUp' || code === 'KeyW') {
        keyState.up = false;
        keyState.jump = false;
      }
      if (code === 'ArrowDown' || code === 'KeyS') keyState.down = false;
      if (code === 'Space' || code === 'KeyZ' || code === 'KeyK') keyState.jump = false;
      if (code === 'KeyX' || code === 'KeyJ' || code === 'ShiftLeft' || code === 'ShiftRight') {
        keyState.attack = false;
      }
      syncInput();
    };

    const onBlur = () => {
      keyState.left = false;
      keyState.right = false;
      keyState.up = false;
      keyState.down = false;
      keyState.jump = false;
      keyState.attack = false;
      syncInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [externalInputRef]);

  return (
    <div className="relative w-full aspect-video bg-[#181425] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full block pixelated"
        aria-label="Ember Knight retro pixel game screen"
      />
      {scanlines && <div className="pointer-events-none absolute inset-0 pixel-scanlines" />}
    </div>
  );
};
