import { ArrowRight, BookOpen, Globe, Languages, Settings, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Language, PlayableFactionId, TravelerAvatarId } from '../game/types.js';
import { VisualThemeSwitch } from './ui/VisualThemeSwitch.js';

interface RiverCoverProps {
  lang: Language;
  onToggleLang: () => void;
  onSettings: () => void;
  onArchives?: () => void;
  onMultiplayer?: () => void;
  onAccount?: () => void;
  accountName?: string;
  eraLabel?: string;
  scenarioSlot?: ReactNode;
  resume: ReactNode;
  playerName: string;
  setPlayerName: (name: string) => void;
  avatar: TravelerAvatarId;
  setAvatar: (avatar: TravelerAvatarId) => void;
  pledge: (id: PlayableFactionId) => void;
}

const lords = [
  { id: 'wei', seal: '魏', en: 'Cao Cao', zh: '曹操', realm: 'Wei' },
  { id: 'shu', seal: '蜀', en: 'Liu Bei', zh: '刘备', realm: 'Shu' },
  { id: 'wu', seal: '吴', en: 'Sun Quan', zh: '孙权', realm: 'Wu' },
] as const;

export function RiverCover(props: RiverCoverProps) {
  const { lang, onToggleLang, onSettings, onArchives, onMultiplayer, onAccount } = props;
  const zh = lang === 'zh';
  return (
    <div className="river-cover">
      <header className="river-cover-nav">
        <div className="river-masthead"><span className="river-seal" aria-hidden="true">三<br />国</span><span>{zh ? '三国志' : 'Three Kingdoms'}</span></div>
        <VisualThemeSwitch lang={lang} showArt />
        <nav aria-label={zh ? '游戏选项' : 'Game options'}>
          {onArchives && <button onClick={onArchives}><BookOpen />{zh ? '存档' : 'Archives'}</button>}
          {onMultiplayer && <button onClick={onMultiplayer}><Globe />{zh ? '联机' : 'Multiplayer'}</button>}
          {onAccount && <button onClick={onAccount} aria-label={props.accountName || (zh ? '账户' : 'Account')} title={props.accountName || (zh ? '账户' : 'Account')}><UserRound /></button>}
          <button onClick={onSettings} aria-label={zh ? '设置' : 'Settings'} title={zh ? '设置' : 'Settings'}><Settings /></button>
          <button onClick={onToggleLang}><Languages />{zh ? 'EN' : '中文'}</button>
        </nav>
      </header>
      <main>
        <section className="river-opening" aria-labelledby="river-cover-title">
          <div className="river-cover-copy">
            <div className="river-period">
              <span aria-hidden="true" />
              {props.eraLabel || (zh ? '建安十九年 · 公元 214 年' : '214 AD  /  Late Han dynasty')}
            </div>
            <h1 id="river-cover-title" lang={lang}>{zh ? <>三国志<sup>AI</sup></> : <>Three<br />Kingdoms<sup>AI</sup></>}</h1>
            <figure className="river-verse">
              <blockquote>
                <p lang="zh" className={zh ? 'river-main-verse' : 'river-original-verse'}>滚滚长江东逝水，<wbr />浪花淘尽英雄。</p>
                {zh ? <p className="river-original-verse">是非成败转头空。<br />青山依旧在，几度夕阳红。</p> :
                  <p className="river-main-verse">East rolls the Yangtze.<br />Its waves sweep heroes away.</p>}
              </blockquote>
              <figcaption>{zh ? '杨慎 ·《临江仙》' : 'Yang Shen  /  Linjiang xian'}</figcaption>
            </figure>
          </div>
          <img className="river-cover-painting" src="/art/river-ink/cover.webp"
            srcSet="/art/river-ink/cover-small.webp 680w, /art/river-ink/cover.webp 1450w"
            sizes="(max-width: 740px) 100vw, 61vw"
            alt={zh ? '一轮红日映着青山，长江卷起白浪。岸边的渔父与樵夫举杯相对。' : 'A red sun hangs over blue-green mountains. The Yangtze breaks into white waves as a fisherman and woodcutter raise their cups on the bank.'} />
        </section>
        {props.resume}
        {props.scenarioSlot}
        <section className="river-lords" aria-labelledby="river-lords-title">
          <h2 id="river-lords-title">{zh ? '择一主而事' : 'Choose your lord'}</h2>
          {lords.map(lord => (
            <button key={lord.id} className={`river-lord ${lord.id}`} onClick={() => props.pledge(lord.id)}>
              <span className="lord-seal" aria-hidden="true">{lord.seal}</span>
              <span><small>{zh ? lord.seal : lord.realm}</small><strong>{lord[lang]}</strong></span>
              <ArrowRight aria-hidden="true" />
            </button>
          ))}
        </section>
      </main>
      <footer className="river-traveller">
        <label>{zh ? '穿越者' : 'Traveller'} <input value={props.playerName} onChange={e => props.setPlayerName(e.target.value)}
          placeholder={zh ? '天命奇士' : 'Chrono-Strategist'} /></label>
        <label>{zh ? '形象' : 'Portrait'} <select value={props.avatar} onChange={e => props.setAvatar(e.target.value as TravelerAvatarId)}>
          <option value="male">{zh ? '男' : 'Male'}</option><option value="female">{zh ? '女' : 'Female'}</option>
        </select></label>
      </footer>
    </div>
  );
}
