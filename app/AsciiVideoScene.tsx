'use client';

import { useEffect, useRef, useState } from 'react';
import './ascii-scene.css';

type Quality = 'high' | 'medium' | 'low';
type GlyphMode = 'phrase' | 'symbols';
const settings: Record<Quality, { columns: number; fps: number }> = {
  high: { columns: 144, fps: 30 },
  medium: { columns: 112, fps: 24 },
  low: { columns: 72, fps: 15 },
};
const characters = ' .·:;+=xX$#%@';
const phraseColumns: Record<Quality, number> = { high: 100, medium: 80, low: 56 };

export default function AsciiVideoScene({ quality, phrase, glyphMode, onGlyphModeChange }: { quality: Quality; phrase: string; glyphMode: GlyphMode; onGlyphModeChange: (mode: GlyphMode) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sampleRef = useRef<HTMLCanvasElement | null>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(7.47);
  const [error, setError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const output = canvasRef.current;
    if (!video || !output) return;
    const sample = sampleRef.current ?? document.createElement('canvas');
    sampleRef.current = sample;
    let frame = 0;
    let lastDraw = 0;
    const phraseCharacters = [...phrase].filter(char => !/\s/.test(char));
    const { fps } = settings[quality];
    const columns = glyphMode === 'phrase' ? phraseColumns[quality] : settings[quality].columns;
    const draw = (stamp: number) => {
      frame = requestAnimationFrame(draw);
      if (stamp - lastDraw < 1000 / fps || video.readyState < 2 || !video.videoWidth) return;
      lastDraw = stamp;
      const end = Math.min(8, Number.isFinite(video.duration) ? video.duration : 8);
      if (video.currentTime >= end) { video.currentTime = 0; void video.play().catch(() => {}); }
      setTime(video.currentTime);
      const rows = Math.max(1, Math.round(columns * video.videoHeight / video.videoWidth * .52));
      if (sample.width !== columns || sample.height !== rows) { sample.width = columns; sample.height = rows; }
      const src = sample.getContext('2d', { willReadFrequently: true });
      const ctx = output.getContext('2d');
      if (!src || !ctx) return;
      src.imageSmoothingEnabled = true;
      src.imageSmoothingQuality = 'high';
      src.drawImage(video, 0, 0, columns, rows);
      const data = src.getImageData(0, 0, columns, rows).data;
      const width = output.clientWidth, height = output.clientHeight;
      if (!width || !height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const backingWidth = Math.round(width * pixelRatio), backingHeight = Math.round(height * pixelRatio);
      if (output.width !== backingWidth || output.height !== backingHeight) { output.width = backingWidth; output.height = backingHeight; }
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.fillStyle = '#10141d'; ctx.fillRect(0, 0, width, height);
      const cellWidth = Math.min(width / columns, height / (rows * 1.55));
      const cellHeight = cellWidth * 1.55;
      const left = (width - columns * cellWidth) / 2, top = (height - rows * cellHeight) / 2;
      ctx.font = glyphMode === 'phrase'
        ? `700 ${Math.max(5, Math.min(cellWidth * .96, cellHeight * .72))}px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`
        : `700 ${Math.max(4, cellHeight * .91)}px Consolas, "Courier New", monospace`;
      ctx.textBaseline = 'top';
      const brightness = new Float32Array(columns * rows);
      for (let i = 0; i < brightness.length; i++) {
        const p = i * 4;
        brightness[i] = (.2126 * data[p] + .7152 * data[p + 1] + .0722 * data[p + 2]) / 255;
      }
      for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
        const i = y * columns + x, p = i * 4;
        const x1 = Math.max(0, x - 1), x2 = Math.min(columns - 1, x + 1);
        const y1 = Math.max(0, y - 1), y2 = Math.min(rows - 1, y + 1);
        const edge = Math.min(.22, (Math.abs(brightness[y * columns + x2] - brightness[y * columns + x1]) + Math.abs(brightness[y2 * columns + x] - brightness[y1 * columns + x])) * .32);
        const value = Math.max(0, Math.min(.999, (brightness[i] - .5) * 1.35 + .5 + edge));
        const char = glyphMode === 'phrase'
          ? phraseCharacters[i % phraseCharacters.length]
          : characters[Math.floor(value * characters.length)];
        if (char === ' ' || (glyphMode === 'phrase' && value < .1)) continue;
        const saturation = (Math.max(data[p], data[p + 1], data[p + 2]) - Math.min(data[p], data[p + 1], data[p + 2])) / 255;
        ctx.globalAlpha = glyphMode === 'phrase' ? Math.min(1, .18 + saturation * 2.2 + edge * .6) : 1;
        const mean = (data[p] + data[p + 1] + data[p + 2]) / 3;
        const colorBoost = glyphMode === 'phrase' ? 1.7 : 1;
        const red = Math.min(255, Math.max(0, Math.round((mean + (data[p] - mean) * colorBoost) * 1.11)));
        const green = Math.min(255, Math.max(0, Math.round((mean + (data[p + 1] - mean) * colorBoost) * 1.11)));
        const blue = Math.min(255, Math.max(0, Math.round((mean + (data[p + 2] - mean) * colorBoost) * 1.11)));
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.fillText(char, left + x * cellWidth, top + y * cellHeight);
      }
      ctx.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);
    void video.play().catch(() => {});
    return () => { cancelAnimationFrame(frame); video.pause(); };
  }, [quality, glyphMode, phrase]);

  return <section className="ascii-scene-shell" aria-label="우사기 ASCII 영상">
    <div className="ascii-scene-stage">
      <div className="ascii-scene-bar"><span><i/> VIDEO FRAME → ASCII</span><span>{glyphMode === 'phrase' ? phraseColumns[quality] : settings[quality].columns} COLUMNS <b>·</b> {time.toFixed(1)}s / {duration.toFixed(1)}s</span></div>
      <div className="ascii-scene-canvas-wrap"><canvas ref={canvasRef} aria-label="우사기 영상의 컬러 ASCII 화면"/><span className="ascii-corner tl"/><span className="ascii-corner tr"/><span className="ascii-corner bl"/><span className="ascii-corner br"/>{error && <p className="ascii-scene-error">영상을 불러올 수 없습니다.</p>}</div>
      <div className="ascii-scene-footer"><span>우사기.mp4</span><div className="ascii-glyph-controls" role="group" aria-label="영상 문자 스타일"><button type="button" aria-pressed={glyphMode === 'phrase'} onClick={() => onGlyphModeChange('phrase')} title={phrase}>문구: {phrase}</button><button type="button" aria-pressed={glyphMode === 'symbols'} onClick={() => onGlyphModeChange('symbols')}>기본 문자</button></div></div>
    </div>
    <video ref={videoRef} src="/usagi.mp4" muted playsInline loop preload="auto" onLoadedMetadata={event => setDuration(Math.min(8, event.currentTarget.duration))} onError={() => setError(true)} style={{ display: 'none' }}/>
  </section>;
}
