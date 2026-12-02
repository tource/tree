'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import AsciiVideoScene from './AsciiVideoScene';

type Theme = 'classic' | 'aurora' | 'candy' | 'gold';
type Quality = 'high' | 'medium' | 'low';
const names: Record<Theme,string> = { classic:'CLASSIC', aurora:'AURORA', candy:'CANDY', gold:'GOLD' };
const guide = [
  ['theme.aurora()', '오로라 테마'],
  ['theme.candy()', '캔디 테마'],
  ['theme.gold()', '골드 테마'],
  ['theme.classic()', '기본 테마'],
  ['snow.blizzard()', '눈보라 켜기 / 끄기'],
  ['sparkle.boost()', '반짝임 강화 / 해제'],
  ['spin.reverse()', '회전 방향 바꾸기'],
  ['quality.high()', '높음 · 가장 촘촘한 문자와 광원'],
  ['quality.medium()', '중간 · 균형 잡힌 품질'],
  ['quality.low()', '낮음 · 가벼운 렌더링'],
  ['tree.phrase("원콜이 전하는")', '트리에 원하는 문구 입력'],
  ['tree.ascii()', '트리를 기본 ASCII 문자로 그리기'],
  ['video.phrase("원콜이 전하는")', '영상에 원하는 문구 입력'],
  ['video.ascii()', '영상을 기본 ASCII 문자로 그리기'],
  ['tree.restart()', '처음부터 다시 그리기'],
];

export default function Home() {
  const frame=useRef<HTMLIFrameElement>(null), inputRef=useRef<HTMLInputElement>(null);
  const [theme,setTheme]=useState<Theme>('classic'),[terminal,setTerminal]=useState(false);
  const [input,setInput]=useState(''),[message,setMessage]=useState('명령어를 직접 입력해 보세요.');
  const [blizzard,setBlizzard]=useState(false),[boost,setBoost]=useState(false),[reverse,setReverse]=useState(false);
  const [treePhrase,setTreePhrase]=useState<string|null>(null);
  const [videoPhrase,setVideoPhrase]=useState('원콜이 전하는'),[videoPhraseEnabled,setVideoPhraseEnabled]=useState(true);
  const [quality,setQuality]=useState<Quality>('medium');
  const [scene,setScene]=useState<'tree'|'video'>('tree'),[videoRestart,setVideoRestart]=useState(0);
  const send=(type:string,value?:boolean|string)=>frame.current?.contentWindow?.postMessage({type,value},window.location.origin);

  useEffect(()=>{if(terminal)inputRef.current?.focus()},[terminal]);
  useEffect(()=>{
    const onSceneReady=(event:MessageEvent)=>{
      if(event.origin!==window.location.origin||event.source!==frame.current?.contentWindow||event.data?.type!=='scene-ready')return;
      send('theme',theme);send('blizzard',blizzard);send('boost',boost);send('reverse',reverse);send('quality',quality);send('tree-phrase',treePhrase??false);
    };
    window.addEventListener('message',onSceneReady);
    return()=>window.removeEventListener('message',onSceneReady);
  },[theme,blizzard,boost,reverse,quality,treePhrase]);
  useEffect(()=>send('theme',theme),[theme]);
  useEffect(()=>send('blizzard',blizzard),[blizzard]);
  useEffect(()=>send('boost',boost),[boost]);
  useEffect(()=>send('reverse',reverse),[reverse]);
  useEffect(()=>send('quality',quality),[quality]);
  useEffect(()=>send('tree-phrase',treePhrase??false),[treePhrase]);
  const syncScene=()=>{send('theme',theme);send('blizzard',blizzard);send('boost',boost);send('reverse',reverse);send('quality',quality);send('tree-phrase',treePhrase??false)};
  const restartTree=()=>send('restart');
  const restartCurrent=()=>{if(scene==='tree')restartTree();else setVideoRestart(v=>v+1)};
  const toggleScene=()=>{setTerminal(false);setScene(v=>v==='tree'?'video':'tree')};
  const execute=(e:FormEvent)=>{
    e.preventDefault();
    const raw=input.trim();
    const phraseCall=raw.match(/^(tree|video)\.phrase\(\s*("(?:\\.|[^"\\])*")\s*\)$/i);
    if(phraseCall){
      try{
        const phrase:unknown=JSON.parse(phraseCall[2]);
        if(typeof phrase!=='string'||!phrase.trim())setMessage('문구를 한 글자 이상 입력해 주세요.');
        else if([...phrase].length>40)setMessage('문구는 40글자 이내로 입력해 주세요.');
        else if(phraseCall[1].toLowerCase()==='tree'){setTreePhrase(phrase);setMessage(`✓ 트리 문구 적용: ${phrase}`)}
        else{setVideoPhrase(phrase);setVideoPhraseEnabled(true);setMessage(`✓ 영상 문구 적용: ${phrase}`)}
      }catch{setMessage('문구는 큰따옴표로 감싸 입력해 주세요. 예: tree.phrase("메리 크리스마스")')}
      setInput('');return;
    }
    const command=raw.toLowerCase().replace(/\s+/g,'');
    const selected=(Object.keys(names) as Theme[]).find(k=>command===`theme.${k}()`);
    if(selected){setTheme(selected);restartTree();setMessage(`✓ ${names[selected]} 테마 적용`)}
    else if(command==='snow.blizzard()'){setBlizzard(v=>!v);setMessage('✓ 눈 효과 변경')}
    else if(command==='sparkle.boost()'){setBoost(v=>!v);setMessage('✓ 반짝임 효과 변경')}
    else if(command==='spin.reverse()'){setReverse(v=>!v);setMessage('✓ 회전 방향 변경')}
    else if(command==='tree.phrase()'){setTreePhrase('원콜이 전하는');setMessage('✓ 트리 문구 적용: 원콜이 전하는')}
    else if(command==='tree.ascii()'){setTreePhrase(null);setMessage('✓ 트리를 기본 ASCII 문자로 바꿨어요.')}
    else if(command==='video.phrase()'){setVideoPhrase('원콜이 전하는');setVideoPhraseEnabled(true);setMessage('✓ 영상 문구 적용: 원콜이 전하는')}
    else if(command==='video.ascii()'){setVideoPhraseEnabled(false);setMessage('✓ 영상을 기본 ASCII 문자로 바꿨어요.')}
    else if(command==='quality.high()'||command==='quality.medium()'||command==='quality.low()'){
      const next=command.slice(8,-2) as Quality;setQuality(next);setMessage(`✓ 화질 ${next.toUpperCase()} 적용`);
    }
    else if(command==='tree.restart()'){restartTree();setMessage('✓ 처음부터 다시 그리는 중')}
    else setMessage('명령어를 찾지 못했어요. 아래 가이드를 보고 직접 입력해 주세요.');
    setInput('');
  };
  return <main className={`experience theme-${theme} scene-${scene}`}>
    {scene==='tree'?<iframe
      ref={frame}
      src="/tree-scene.html"
      title="3D 문자 크리스마스 트리"
      className="scene-frame"
      onLoad={syncScene}
    />:<AsciiVideoScene key={videoRestart} quality={quality} phrase={videoPhrase} glyphMode={videoPhraseEnabled?'phrase':'symbols'} onGlyphModeChange={mode=>setVideoPhraseEnabled(mode==='phrase')}/>}
    {scene==='tree'&&<div className="vignette" aria-hidden="true"/>}
    <header className="topbar"><div className="brand"><span className="brand-star">✳</span><span>CHRISTMAS<span className="brand-light">.JS</span></span></div>
      <div className="top-actions"><button type="button" onClick={toggleScene} className="chrome-button clip-menu" aria-label={scene==='tree'?'ASCII 영상으로 전환':'크리스마스 트리로 전환'} aria-pressed={scene==='video'}><span>{scene==='tree'?'▦':'✳'}</span><span>{scene==='tree'?'ASCII 영상':'크리스마스 트리'}</span></button><label className="quality-control"><span>화질</span><select value={quality} onChange={e=>setQuality(e.target.value as Quality)} aria-label="렌더링 화질"><option value="high">높음</option><option value="medium">중간</option><option value="low">낮음</option></select></label><button onClick={restartCurrent} className="chrome-button" aria-label="다시 시작"><span>↺</span><span className="button-text">다시 시작</span></button>
      <button onClick={()=>setTerminal(v=>!v)} className="chrome-button primary" aria-expanded={terminal}><span className="terminal-icon">&gt;_</span><span className="button-text">터미널 {terminal?'닫기':'열기'}</span></button></div></header>
    <div className="scene-label"><span className="signal"/> {scene==='tree'?'ASCII CHRISTMAS':'ASCII MOTION'} <span className="divider">/</span> {scene==='tree'?'360° LOOP':'VIDEO LOOP'}</div>
    {scene==='tree'?<aside className="effects" aria-label="현재 적용 중인 효과"><span className="effects-heading">ACTIVE EFFECTS</span><span>THEME: {names[theme]}</span><span>SNOW: {blizzard?'BLIZZARD':'GENTLE'}</span><span>SPARKLE: {boost?'BOOST':'NORMAL'}</span><span>SPIN: {reverse?'REVERSE':'CLOCKWISE'}</span><span className="effect-phrase" title={treePhrase??'ASCII'}>LETTERS: {treePhrase??'ASCII'}</span><span>QUALITY: {quality.toUpperCase()}</span></aside>:<aside className="effects" aria-label="현재 영상 상태"><span className="effects-heading">VIDEO STATUS</span><span>SOURCE: 우사기.mp4</span><span className="effect-phrase" title={videoPhraseEnabled?videoPhrase:'ASCII'}>LETTERS: {videoPhraseEnabled?videoPhrase:'ASCII'}</span><span>ASCII QUALITY: {quality.toUpperCase()}</span><span>LOOP: ON</span></aside>}
    {scene==='tree'&&<div className="bottom-note">/ * coded with wonder * /</div>}
    {terminal&&<div className="terminal-backdrop" onClick={()=>setTerminal(false)}><section className="terminal" role="dialog" aria-label="크리스마스 코드 터미널" onClick={e=>e.stopPropagation()}>
      <div className="terminal-header"><div className="window-dots"><i/><i/><i/></div><span>christmas-terminal — interactive</span><button onClick={()=>setTerminal(false)} aria-label="터미널 닫기">×</button></div>
      <div className="terminal-body"><div className="terminal-welcome">MERRY CHRISTMAS <span>v.2026</span></div><p>아래 코드를 직접 입력하고 Enter를 눌러보세요.</p><div className="terminal-message" role="status">{message}</div>
      <form onSubmit={execute} className="command-line"><label htmlFor="command-input">guest@christmas:~$</label><input ref={inputRef} id="command-input" value={input} onChange={e=>setInput(e.target.value)} placeholder="theme.aurora()" autoComplete="off" spellCheck={false}/><button type="submit">실행</button></form>
      <div className="guide-heading">COMMAND GUIDE <span>직접 입력</span></div><div className="guide-list">{guide.map(([command,detail])=><div key={command}><code>{command}</code><span>{detail}</span></div>)}</div>
      </div></section></div>}
  </main>;
}
