import React, { useEffect, useRef } from 'react';
import { GameEngine } from '../game/rustEngine';
import type { ArmorPaletteId } from '../game/sprites';
import type {
  Difficulty,
  GameMilestoneEvent,
  HudSnapshot,
  InputState,
  KeyAction,
  KeyBindings,
} from '../game/types';

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'Space',
  attack: 'KeyX',
  dash: 'KeyC',
};

const SECONDARY_KEYS: Record<KeyAction, string[]> = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['ArrowUp', 'KeyW', 'KeyZ'],
  attack: ['KeyJ', 'ShiftLeft', 'ShiftRight'],
  dash: ['KeyL', 'KeyK'],
};

interface GameCanvasProps {
  onEngineReady: (engine: GameEngine) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMilestone?: (event: GameMilestoneEvent) => void;
  onGamepadChange?: (name: string | null) => void;
  initialHighScore: number;
  difficulty: Difficulty;
  newGamePlus: boolean;
  armorId: ArmorPaletteId;
  keyBindings: KeyBindings;
  suspendKeyboard?: boolean;
  scanlines: boolean;
  onTogglePauseShortcut: () => void;
  onRestartShortcut: () => void;
  onToggleMuteShortcut: () => void;
  externalInputRef: React.MutableRefObject<Partial<InputState>>;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  onEngineReady,
  onHudUpdate,
  onMilestone,
  onGamepadChange,
  initialHighScore,
  difficulty,
  newGamePlus,
  armorId,
  keyBindings,
  suspendKeyboard = false,
  scanlines,
  onTogglePauseShortcut,
  onRestartShortcut,
  onToggleMuteShortcut,
  externalInputRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const keyBindingsRef = useRef<KeyBindings>(keyBindings);
  keyBindingsRef.current = keyBindings;
  const suspendKeyboardRef = useRef<boolean>(suspendKeyboard);
  suspendKeyboardRef.current = suspendKeyboard;

  const callbacksRef = useRef({
    onHudUpdate,
    onMilestone,
    onEngineReady,
    onGamepadChange,
    onTogglePauseShortcut,
    onRestartShortcut,
    onToggleMuteShortcut,
  });
  callbacksRef.current = {
    onHudUpdate,
    onMilestone,
    onEngineReady,
    onGamepadChange,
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
      (event) => callbacksRef.current.onMilestone?.(event),
    );
    engine.setArmor(armorId);
    engine.setDifficulty(difficulty);
    engine.setNewGamePlus(newGamePlus);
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
    engineRef.current?.setNewGamePlus(newGamePlus);
  }, [newGamePlus]);

  useEffect(() => {
    engineRef.current?.setArmor(armorId);
  }, [armorId]);

  useEffect(() => {
    const keyState: Record<KeyAction, boolean> = {
      left: false,
      right: false,
      jump: false,
      attack: false,
      dash: false,
    };
    let downKeyDown = false;

    const padState: Record<KeyAction, boolean> = {
      left: false,
      right: false,
      jump: false,
      attack: false,
      dash: false,
    };
    let downPadDown = false;

    const syncInput = () => {
      const ext = externalInputRef.current;
      engineRef.current?.setInput({
        left: Boolean(keyState.left || padState.left || ext.left),
        right: Boolean(keyState.right || padState.right || ext.right),
        down: Boolean(downKeyDown || downPadDown || ext.down),
        jump: Boolean(keyState.jump || padState.jump || ext.jump),
        attack: Boolean(keyState.attack || padState.attack || ext.attack),
        dash: Boolean(keyState.dash || padState.dash || ext.dash),
      });
    };

    const resolveActions = (code: string): KeyAction[] => {
      const b = keyBindingsRef.current;
      const customPrimaryCodes = new Set<string>(Object.values(b));
      const matched: KeyAction[] = [];
      (['left', 'right', 'jump', 'attack', 'dash'] as KeyAction[]).forEach((action) => {
        if (b[action] === code) {
          matched.push(action);
        } else if (!customPrimaryCodes.has(code) && SECONDARY_KEYS[action].includes(code)) {
          matched.push(action);
        }
      });
      return matched;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (suspendKeyboardRef.current) return;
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

      if (code === 'ArrowDown' || code === 'KeyS') {
        downKeyDown = true;
      }
      for (const action of resolveActions(code)) {
        keyState[action] = true;
      }
      syncInput();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowDown' || code === 'KeyS') {
        downKeyDown = false;
      }
      for (const action of resolveActions(code)) {
        keyState[action] = false;
      }
      syncInput();
    };

    const onBlur = () => {
      keyState.left = false;
      keyState.right = false;
      downKeyDown = false;
      keyState.jump = false;
      keyState.attack = false;
      keyState.dash = false;
      syncInput();
    };

    // Standard Gamepad polling loop
    let prevStart = false;
    let prevSelect = false;
    let lastPadName: string | null = null;
    let padRaf = 0;

    const pollGamepad = () => {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads ? Array.from(pads).find((p): p is Gamepad => Boolean(p && p.connected)) : undefined;
      const padName = pad ? pad.id : null;
      if (padName !== lastPadName) {
        lastPadName = padName;
        callbacksRef.current.onGamepadChange?.(padName);
      }

      if (pad) {
        const axisX = pad.axes[0] ?? 0;
        const axisY = pad.axes[1] ?? 0;
        const dpadLeft = Boolean(pad.buttons[14]?.pressed);
        const dpadRight = Boolean(pad.buttons[15]?.pressed);
        const dpadUp = Boolean(pad.buttons[12]?.pressed);
        const dpadDown = Boolean(pad.buttons[13]?.pressed);
        const btnA = Boolean(pad.buttons[0]?.pressed);
        const btnB = Boolean(pad.buttons[1]?.pressed);
        const btnX = Boolean(pad.buttons[2]?.pressed);
        const btnRB = Boolean(pad.buttons[5]?.pressed);
        const btnRT = Boolean(pad.buttons[7]?.pressed);
        const btnStart = Boolean(pad.buttons[9]?.pressed);
        const btnSelect = Boolean(pad.buttons[8]?.pressed);

        padState.left = dpadLeft || axisX < -0.32;
        padState.right = dpadRight || axisX > 0.32;
        downPadDown = dpadDown || axisY > 0.45;
        padState.jump = btnA || dpadUp;
        padState.attack = btnX;
        padState.dash = btnB || btnRB || btnRT;

        const engine = engineRef.current;
        if (engine) {
          if (btnStart && !prevStart) {
            const st = engine.getState();
            if (st === 'TITLE_MENU') {
              engine.startNewGame(0);
            } else if (st === 'ROUND_SUMMARY') {
              engine.nextStage();
            } else if (st === 'GAME_OVER') {
              engine.restartStage();
            } else {
              callbacksRef.current.onTogglePauseShortcut();
            }
          }
          if (btnSelect && !prevSelect) {
            const st = engine.getState();
            if (st === 'PLAYING' || st === 'PAUSED' || st === 'GAME_OVER') {
              callbacksRef.current.onRestartShortcut();
            }
          }
        }
        prevStart = btnStart;
        prevSelect = btnSelect;
        syncInput();
      } else if (
        padState.left ||
        padState.right ||
        downPadDown ||
        padState.jump ||
        padState.attack ||
        padState.dash
      ) {
        padState.left = false;
        padState.right = false;
        downPadDown = false;
        padState.jump = false;
        padState.attack = false;
        padState.dash = false;
        prevStart = false;
        prevSelect = false;
        syncInput();
      }

      padRaf = requestAnimationFrame(pollGamepad);
    };

    const onPadEvent = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads ? Array.from(pads).find((p): p is Gamepad => Boolean(p && p.connected)) : undefined;
      const padName = pad ? pad.id : null;
      if (padName !== lastPadName) {
        lastPadName = padName;
        callbacksRef.current.onGamepadChange?.(padName);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('gamepadconnected', onPadEvent);
    window.addEventListener('gamepaddisconnected', onPadEvent);
    padRaf = requestAnimationFrame(pollGamepad);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('gamepadconnected', onPadEvent);
      window.removeEventListener('gamepaddisconnected', onPadEvent);
      cancelAnimationFrame(padRaf);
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
