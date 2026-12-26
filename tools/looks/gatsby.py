G='linear-gradient(180deg,#fbeec4,#d3aa57 48%,#8a6126)'
GH='linear-gradient(90deg,#8a6126,#fbeec4 50%,#8a6126)'
def loop(k):
    k=f'{k}px' if not isinstance(k,str) else k
    L=lambda m:f'calc({m}*var(--sx) + {k})' if m else k
    R=lambda m:f'calc(100% - {m}*var(--sx) - {k})' if m else f'calc(100% - {k})'
    Y=lambda m:f'calc({m}*var(--sy) + {k})' if m else k
    p=[(L(0),Y(2)),(L(1),Y(2)),(L(1),Y(1)),(L(2),Y(1)),(L(2),Y(0)),(R(2),Y(0)),(R(2),Y(1)),(R(1),Y(1)),(R(1),Y(2)),(R(0),Y(2)),(R(0),f'calc(100% - {k})'),(L(0),f'calc(100% - {k})'),(L(0),Y(2))]
    return ','.join(f'{a} {b}' for a,b in p)
step=f'polygon({loop("0px")})'
def ring(*ks): return 'polygon(evenodd,'+','.join(loop(k) for k in ks)+')'
fan=lambda c:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 104 56' fill='none' stroke='%23"+c+"' stroke-width='3'%3E"+''.join((lambda q:f"%3Cpath d='M52 52L{52+__import__('math').cos(q)*50:.1f} {52+__import__('math').sin(q)*50:.1f}'/%3E")(3.14159+3.14159*(k+.5)/9) for k in range(9))+"%3C/svg%3E\")"
rays="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' stroke='%23d3aa57' stroke-width='1.2'%3E"+''.join((lambda q:f"%3Cpath d='M{200+__import__('math').cos(q)*70:.0f} {300+__import__('math').sin(q)*70:.0f}L{200+__import__('math').cos(q)*520:.0f} {300+__import__('math').sin(q)*520:.0f}'/%3E")(3.14159+3.14159*k/22) for k in range(23))+"%3C/svg%3E\")"
fonts=''
for f,w in (('limelight',400),('josefin-sans',400),('josefin-sans',600),('josefin-sans',700)):
    for sub,u in (('latin-ext','U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'),('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200C,U+200E-206F,U+20AC,U+2122,U+2212,U+2215')):
        rng='400 900' if f=='limelight' else {400:'100 500',600:'600',700:'700 900'}[w]
        # Josefin Sans has small letters that sit high: a little larger, and centred
        adj='' if f=='limelight' else 'size-adjust:108%;ascent-override:82%;descent-override:30%;line-gap-override:0%;'
        fonts+=f'@font-face{{font-family:"{"Limelight" if f=="limelight" else "Josefin"}";font-weight:{rng};font-display:swap;{adj}src:url(/fonts/gatsby/{f}-{sub}-{w}-normal.woff2) format("woff2");unicode-range:{u}}}\n'
g='html[data-theme=gatsby]'
css=f'''/* The 1920s look. Fonts: Limelight, Josefin Sans, Noto Emoji (one colour), all SIL Open Font License (fonts/LICENSE.txt) */
{fonts}{open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'mono.css')).read()}
{g}{{
--bg:#091110;--panel:#0d1817;--panel2:#14241f;--line:#d3aa5752;--text:#f8efd8;--muted:#a5b3a8;--accent:#d3aa57;--accent2:#1c5145;--good:#2c7f69;--bad:#a2433c;--warn:#d3aa57;
--ok:#8fd6b4;--ok2:#a5e2c4;--ok3:#8fd6b4;--no:#e79a8c;--no2:#f0aca0;--no3:#e79a8c;--ok-bg:#143c31;--ok-bg2:#143c31;--no-bg:#43201d;--no-bg2:#43201d;--warn-bg:#33270f;--warn-bg2:#33270f;--warn-tx:#fbeec4;--warn-tx2:#fbeec4;
--gold:#e2bd6d;--gold2:#e9c87c;--gold3:#fbeec4;--gold4:#e9c87c;--field:#060b0b;--bar:#070b0b;--bar2:#070b0bf2;--pick:#1c4a3e;--pick2:#1c4a3e99;--acc-tx:#e9c87c;--chip:#14241f;--deep:#070b0b;--ok-fill:#1b5a49;--ok-fill2:#1b5a4966;
--g1:#d3aa570f;--g2:#d3aa5714;--g3:#d3aa5718;--g4:#d3aa5740;--g5:#d3aa5733;--g6:#d3aa5766;--pause:#d3aa57;--on-gold:#0d1413;--on-dot:#0d1413;--hi:#fbeec4;
--c0:#d3aa57;--c1:#3f927c;--c2:#c0675c;--c3:#7ba0bd;--c4:#a78bb4;--c5:#e9dfc3;--o:none;
--sea:#0d2420;--land:#d9cda9;--border:#8c7a4c;--hit:#e2a93f;--out-land:138,163,150;--out-line:233,223,195;--out-hit:#e2bd6d;
--font:"Mono Emoji","Josefin","GN Emoji",system-ui,-apple-system,"Segoe UI",sans-serif;--disp:"Mono Emoji","Limelight","Josefin","GN Emoji",Georgia,serif;--emo:"GN Emoji","Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",var(--font);
--r:0px;--rk:0;--pill:0px;--G:{G};--GH:{GH};--edge:#d3aa57;--sx:14px;--sy:7px}}
{g} body,{g}.win body,{g}.win :is(button,input,select,textarea){{font-family:var(--font)}}
{g} .emo,{g} .avatar,{g} .flying span,{g} .react-bar button,{g} .faces-pick button,{g} .buzzers span,{g} .hl-emo{{font-family:var(--emo)!important}}
{g} :is(h1,h2,.tv-title,.tv-prompt,.big,.mid,.countdown,.spot-name,.spot-place,.spot-pts,.quip-big,.fb-tv,.fb-prompt,.hl-num,.hl-name,.pearls text,.buzz,.stopclock .num,.result,.letters,.reveal-pts,.tv-go,.blink-now){{font-family:var(--disp);font-weight:400;letter-spacing:0}}
{g} .tv-prompt[style*="font-size"],{g} .tv-prompt.long,{g} .hl-tv .tv-prompt{{font-family:var(--font);font-weight:600}}
{g} .shape{{display:none}}
{g} .avatar{{box-shadow:0 0 0 .045em #070b0b,0 0 0 .11em var(--edge);color:#fbeec4}}
{g} span.avatar{{filter:saturate(.45) brightness(.82)}}
{g} .pearls{{display:block;width:100%;height:auto;overflow:visible}}{g} .pearls text{{fill:#fbeec4}}{g} .pearls.low text{{fill:#f0aca0}}{g} .pearls.low .pend{{stroke:#c0675c}}
{g} .seg button.on,{g} .hl-note.S,{g} .rt .top{{color:#0d1413}}

/* ---------- TV ---------- */
{g} .tv-stage{{--tw:9.4vw;--cw:77vw;--sx:3.4vw;--sy:2.6vh;padding:2.4vh calc(var(--tw) + 1vw) 2.4vh;background:radial-gradient(ellipse 90% 90% at 50% 30%,#1b332e,#070b0b)}}
{g} .tv-stage.wide-stage{{--tw:2.6vw;--cw:92vw}}
{g} .backdrop{{display:none}}
{g} .deco{{position:absolute;inset:0;z-index:0;pointer-events:none}}{g} .deco-rays{{position:absolute;inset:0;width:100%;height:100%}}
{g} .tower{{position:absolute;top:0;height:100%;width:var(--tw);transition:width 1s cubic-bezier(.6,0,.2,1)}}{g} .tower.l{{left:0}}{g} .tower.r{{right:0}}
{g} .wide-stage .deco-rays{{opacity:.45;transition:opacity 1s}}
{g} .tv-head{{font-size:clamp(12px,1.35vw,24px);color:#a5b3a8}}{g} .tv-head b{{font-family:var(--disp);font-weight:400;color:#e2bd6d;font-size:1.25em}}
{g} .tv-main{{gap:2.4vh}}
{g} .tv-sub{{color:#c3cdc1}}
{g} .tv-title{{color:#fbeec4;font-weight:400}}
/* the frame of the question: steps at the top, a thick and a thin gold line */
{g} .ask,{g} .intro-in .tv-prompt,{g} .fb-tv,{g} .quip-big{{position:relative;isolation:isolate;color:#fbeec4;padding:calc(1.2*var(--sy) + 1.6vh) calc(2*var(--sx) + 1vw) 3.6vh;min-width:min(58vw,var(--cw));max-width:var(--cw);background:none;border:0;box-shadow:none;box-sizing:border-box}}
{g} :is(.ask,.intro-in .tv-prompt,.fb-tv,.tv .quip-big)::before{{content:"";position:absolute;inset:0;z-index:-2;background:#070b0b;clip-path:{step}}}
{g} :is(.ask,.intro-in .tv-prompt,.fb-tv,.tv .quip-big)::after{{content:"";position:absolute;inset:0;z-index:-1;background:var(--GH);clip-path:{ring(0,'.55vh','1.5vh','1.72vh')}}}
{g} .ask{{font-size:clamp(28px,4.7vw,92px);line-height:1.14}}{g} .ask.mid{{font-size:clamp(24px,3.7vw,72px)}}{g} .ask.long{{font-size:clamp(20px,2.7vw,52px);line-height:1.25}}
{g} .tv-task{{background:none;color:#e2bd6d;font-weight:600;padding:0}}
/* the answers: plaques with a fan, green and gold in turn */
{g} .tv-opts{{width:min(78vw,var(--cw));gap:1.6vh 1.2vw}}
{g} .tv-opts div,{g} .answers button{{--pl:#16463c;--ln:var(--G);--tx:#fbeec4;--fan:{fan('d3aa57')};position:relative;isolation:isolate;border-radius:0;color:var(--tx);text-shadow:none;outline:0!important;font-weight:600;justify-content:center;text-align:center}}
{g} .tv-opts div{{--sx:1.7vw;--sy:1.5vh;padding:3.4vh 1.4vw 1.8vh;font-size:clamp(20px,2.7vw,50px);min-height:12.5vh;box-sizing:border-box;line-height:1.1}}
{g} :is(.tv-opts div,.answers button):is(:nth-child(2),:nth-child(3),:nth-child(6)){{--pl:var(--G);--tx:#0d1413;--fan:{fan('0d1413')}}}
{g} :is(.tv-opts div,.answers button)::before{{content:"";position:absolute;inset:0;z-index:-2;background:var(--pl);clip-path:{step}}}
{g} :is(.tv-opts div,.answers button)::after{{content:"";position:absolute;inset:0;z-index:-1;background:var(--ln);clip-path:{ring(0,'var(--bw,.4vh)')}}}
{g} .tv-opts.short{{grid-template-columns:repeat(4,1fr);width:min(72vw,var(--cw))}}{g} .tv-opts.short div{{flex-direction:column;min-height:23.5vh;justify-content:flex-end;padding:0 .8vw 3.4vh;font-size:clamp(18px,2.75vw,50px)}}
{g} .tv-opts.short:not(.tinted) div::before{{background:var(--fan) 50% 4.8vh/6.6vw no-repeat,var(--pl)}}
{g} .tv-opts.short:is(.tall,.reveal):not(.tinted) div::before{{background:var(--fan) 50% 3.1vh/4.2vw no-repeat,var(--pl)}}
{g} .tv-opts.six{{grid-template-columns:repeat(3,1fr)}}
{g} .tinted>*{{clip-path:{step};background-clip:border-box}}{g} .tinted>*::before{{display:none}}
{g} .tv-opts.reveal div{{--pl:#16463c;--tx:#fbeec4;--fan:{fan('d3aa57')};transform:none}}{g} .tv-opts.reveal .grow{{flex:0 1 auto}}{g} .tv-opts.reveal .cnt{{display:none}}{g} .tv-opts.reveal .faces{{justify-content:center;flex:0 0 100%;min-height:44px}}{g} .tv-opts.short.reveal div{{justify-content:flex-end;padding-bottom:2vh;flex-wrap:nowrap}}{g} .tv-opts.short.reveal .faces{{flex:none}}
{g} .tv-opts.reveal .ok{{--pl:var(--G);--tx:#0d1413;--fan:{fan('0d1413')};filter:drop-shadow(0 0 3.4vh #e2bd6d88)}}{g} .tv-opts.reveal .dim{{opacity:.42}}
{g} .tv-time{{width:min(76vw,var(--cw))}}{g} .doodle-play .tv-time,{g} .art-side .pearls{{width:100%}}
/* the players: names on the floor, gold line = has answered */
{g} .tv-players{{gap:1.4vh 1.8vw;max-width:var(--cw)}}
{g} .tv-pl[style]{{font-size:clamp(14px,1.65vw,32px)!important}}{g} .art-side .tv-pl[style]{{font-size:clamp(12px,1.3vw,24px)!important}}{g} .tv-pl{{font-weight:600;color:#cbd3c6;padding-bottom:.7vh;border-bottom:.45vh solid transparent;animation-name:fadein}}{g} .tv-pl.done{{color:#fff;border-image:var(--GH) 1}}{g} .tv-pl.done .avatar{{box-shadow:0 0 0 .045em #070b0b,0 0 0 .11em #fbeec4}}
@keyframes fadein{{from{{opacity:0}}}}
{g} .lob .tv-pl{{color:#fbeec4;border-bottom:0}}
{g} .tv-qr{{border-radius:0;background:#fbf6e6;box-shadow:0 0 0 .5vh #070b0b,0 0 0 1vh #d3aa57,0 0 0 1.6vh #070b0b,0 0 0 1.75vh #d3aa57;margin:1.8vh}}
/* tables */
{g} .rt{{gap:1vh .7vw;width:var(--cw)}}{g} .rt>div{{background:#0b1514;border-bottom:.35vh solid #d3aa5766;font-weight:600;padding:.6vh .9vw .5vh .6vw}}{g} .rt>div.top{{background:var(--G);border-color:transparent}}{g} .rt .top .avatar{{box-shadow:0 0 0 .1em #070b0b}}
{g} .trow{{border-color:#d3aa5733}}{g} .trow.ok{{background:linear-gradient(90deg,transparent,#1b5a4988 30%,#1b5a4988 70%,transparent)}}{g} .trow .nm{{font-weight:600}}
{g} .brow{{font-weight:600}}{g} .brow::before{{background:#0b1514;border-bottom:.3vh solid #d3aa5759}}{g} .brow.lead{{color:#0d1413}}{g} .brow.lead::before{{background:var(--G)}}{g} .brow.lead .n,{g} .brow.lead .mv{{color:#0d1413}}{g} .brow.up:not(.lead)::before{{background:#143c31}}
{g} .tv-board .rank .sc,{g} .tv .rank .sc{{color:#e9c87c!important}}
{g} .at-row.first{{background:var(--G);color:#0d1413;box-shadow:none}}{g} .at-row.first :is(.n,small){{color:#0d1413}}
{g} .pick{{background:#0b1514;border:.25vh solid #d3aa5788;font-weight:600}}{g} .pick.ok{{background:var(--G);color:#0d1413;border-color:transparent}}
{g} .answer-line{{color:#8fa198}}{g} .answer-line.show{{color:#e9c87c}}
{g} .tv-main .tv-title[style*="--good"]{{color:#e9c87c!important}}
{g} .vrow.win{{color:#e9c87c;font-weight:600}}
/* pictures hang in gold frames */
{g} :is(.tv-media:not(.blink-media):not(.outline):not(.flashgap),.blink-pic,.pic-side img:not(.flag),.wmap.tv-map,.outline.tv-media,.blink-media:not(.flashgap):not(div),.blink-media img,.draw-tv,.gallery img,.draw-grid img){{border-radius:0;box-shadow:0 0 0 .4vh #070b0b,0 0 0 .8vh #d3aa57,0 0 0 1.3vh #070b0b,0 0 0 1.42vh #d3aa57,0 2vh 7vh #000}}
{g} :is(.tv-media,.blink-pic,.draw-tv):not(.flashgap){{margin-top:1.5vh;margin-bottom:1vh}}{g} .pic-side{{padding:1.5vh}}{g} .gallery,{g} .draw-grid{{gap:3.4vh 2.6vw;padding:1.5vh 0}}{g} .gallery .best img{{outline:0;box-shadow:0 0 0 .4vh #070b0b,0 0 0 1.2vh #fbeec4,0 0 5vh #e2bd6d88}}
{g} .doodle-play .ask{{min-width:0;width:100%;font-size:clamp(20px,2.7vw,50px)}}{g} .doodle-play .tv-opts{{width:100%;grid-template-columns:1fr}}{g} .doodle-play .tv-opts div{{min-height:9vh;padding:2.4vh 1vw 1vh;--sy:1.1vh}}{g} .doodle-play .tv-opts div::before{{background:var(--pl)!important}}
{g} .tv-pl[style*="opacity"]{{opacity:.72!important}}
{g} .outline{{background:radial-gradient(circle at 50% 45%,#1b3a33,#0a1413)!important}}
{g} .tv .art img{{border:1vh solid #b98f45;border-image:linear-gradient(135deg,#fbeec4,#a87b36 35%,#e2bd6d 60%,#7a5420) 1;box-shadow:0 0 0 .4vh #070b0b,0 0 0 .55vh #d3aa57,0 2vh 8vh #000}}
{g} .art-opts>div{{border-radius:0;border-left:.5vh solid #d3aa57;background:#0b1514;font-weight:600}}{g} .art-opts>div>b{{background:none;color:#e9c87c;font-family:var(--disp);font-weight:400;border-radius:0}}{g} .art-opts .real{{background:var(--G);color:#0d1413}}{g} .art-opts .real>b{{background:none;color:#0d1413}}{g} .art-opts .fake{{background:#43201d;border-color:#a2433c}}{g} .art-opts .fake>b{{background:none;color:#f0aca0}}{g} .art-opts .cur{{background:#6b2d28}}{g} .art-opts .real.cur{{background:var(--G)}}
{g} .pin-goal{{border-radius:0;border-left:.5vh solid #d3aa57;background:#0b1514}}{g} .pin-goal b{{font-family:var(--disp);font-weight:400;color:#fbeec4}}{g} .mk.goal b{{border-radius:0;background:#070b0bee;box-shadow:0 0 0 1px #d3aa57}}
/* higher or lower */
{g} .hl-card{{background:#0b1514!important;border:1px solid #d3aa57;outline:1px solid #d3aa5755;outline-offset:-7px;border-radius:0!important}}{g} .hl-card.soon{{border:2px dashed #d3aa5766;outline:0}}{g} .hl-name{{color:#fbeec4}}{g} .hl-vs{{transform:translate(-50%,-50%) rotate(45deg);border-radius:0;background:var(--G);color:#0d1413;width:36px;height:36px;font-size:0}}{g} .hl-vs::after{{content:"▲";font-size:18px;transform:rotate(-45deg);font-family:system-ui}}{g} .hl-vs.down::after{{content:"▼"}}{g} .hl-vs.up,{g} .hl-vs.down{{background:var(--G);color:#0d1413}}{g} .tv .hl-vs{{width:9vh;height:9vh}}{g} .tv .hl-vs::after{{font-size:4vh}}
{g} .hl-note{{border-radius:0;background:none!important;color:#e2bd6d!important;border:1px solid #d3aa57}}{g} .hl-ask b{{color:#e9c87c}}
{g} .hl-btns button{{border-radius:0;border:0;position:relative}}{g} .hl-btns .up{{background:var(--G);color:#0d1413}}{g} .hl-btns .down{{background:#16463c;color:#fbeec4;box-shadow:inset 0 0 0 2px #d3aa57}}{g} .hl-btns .picked{{outline:3px solid #fbeec4;outline-offset:4px;box-shadow:none}}
{g} .tl-mix div,{g} .tl-ev div{{border-radius:0;background:#0b1514;font-weight:600}}{g} .tl-ev b{{font-family:var(--disp);font-weight:400;color:#fbeec4}}{g} .tl-ev i{{border-radius:0;transform:rotate(45deg);border-color:#070b0b;box-shadow:0 0 0 .2vh #d3aa57}}{g} .tl-line:before{{background:var(--GH);height:.35vh}}
{g} .said>div,{g} .quip-grid div,{g} .quip-chips span{{border-radius:0;background:#0b1514;border-bottom:.3vh solid #d3aa5759}}
{g} .cloze.full{{color:#e9c87c;text-decoration-color:#d3aa5777}}{g} .fb-tv{{border-radius:0;font-weight:400;max-width:var(--cw)}}{g} .tv .quip-big{{padding-top:calc(2*var(--sy) + 3vh);padding-bottom:5vh}}
{g} .letters b{{border-color:#d3aa57;color:#fbeec4;font-weight:400}}
{g} .intro-icon,{g} .trophy,{g} .aw-icon,{g} .drum-box,{g} .blink-tv,{g} .listen,{g} .ph-icon,{g} .look-tv{{color:#e2bd6d;font-family:var(--font)}}
{g} .intro-in .intro-icon{{font-size:15vh;animation:fadein .8s}}{g} .award .aw-icon{{font-size:14vh;animation:fadein .8s}}{g} .intro-in .tv-prompt{{font-family:var(--font);font-weight:600;line-height:1.3;max-width:var(--cw)!important}}
{g} .award .tv-title{{color:#e9c87c}}{g} .listen i{{border-color:#d3aa57}}
{g} .splash{{background:radial-gradient(ellipse at 50% 40%,#1b332ef5,#070b0bfa)}}{g} .splash .avatar{{animation:pop .5s}}
{g} .rays{{display:none}}
{g} .plain{{font-family:var(--font)!important;font-weight:700!important;letter-spacing:.05em}}
{g} .pic-side .outline{{box-shadow:0 0 0 .4vh #070b0b,0 0 0 .7vh #d3aa57}}
{g} .c1 :is(.spot-place,.spot-name,.spot-pts){{background:var(--G);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;padding:0 .1em}}{g} .c1 .spot-pts small{{color:#a5b3a8}}{g} .c2 .spot-place{{color:#d6dcd8}}{g} .c3 .spot-place{{color:#d19a72}}{g} .spot-name{{color:#fbeec4;text-shadow:none!important}}{g} .spot-place{{text-transform:none}}
{g} .tv-go.wait{{background:#5c211d}}{g} .tv-go.go{{background:var(--G);color:#0d1413}}
{g} .tv-paused,{g} .practice-pill{{border-radius:0;background:var(--G);color:#0d1413}}
{g} .stopclock .num{{color:#fbeec4}}{g} .stopclock .tgt b{{color:#e9c87c}}{g} .reveal-pts{{border-radius:0;background:#070b0be6;color:#e9c87c}}
{g} .flying small{{border-radius:0}}{g} .tv-sound{{border-radius:0}}

/* ---------- phones ---------- */
{g} body:not(.tv){{background:{rays} 50% 0/max(560px,100vw) auto no-repeat,radial-gradient(ellipse 120% 60% at 50% 0,#1b332e,#091110) no-repeat #091110;background-blend-mode:soft-light,normal}}
{g} .card{{border:1px solid #d3aa57;outline:1px solid #d3aa5747;outline-offset:-6px;background:#0c1716f2;padding:18px 16px}}{g} .card.tight{{padding:12px 14px}}{g} .card.flat{{outline:0}}
{g} :is(h1,h2){{color:#fbeec4;line-height:1.2}}{g} h1{{font-size:2rem}}{g} h2{{font-size:1.45rem}}{g} h3{{color:#e2bd6d;font-weight:700}}
{g} button,{g} .btn{{background:var(--G);color:#0d1413;font-weight:700}}
{g} button.sec,{g} .btn.sec{{background:#14241f;color:#f8efd8!important;border:1px solid #d3aa5788}}{g} button.ghost{{background:none;color:#a5b3a8;border:1px solid #d3aa5759}}{g} button.bad{{background:#8c3731;color:#fff}}
{g} button.good{{background:var(--G);color:#0d1413}}
{g} input,{g} select,{g} textarea{{border:1px solid #d3aa57;background:#060b0b;color:#fbeec4;font-size:1.1rem}}{g} :is(input,textarea):focus{{outline:2px solid #fbeec4}}{g} ::placeholder{{color:#83938a}}
{g} .pill,{g} .pill.acc{{background:none;border:1px solid #d3aa5788;color:#e2bd6d;text-transform:none;letter-spacing:0;font-size:.85rem}}
{g} .task{{color:#e2bd6d}}{g} .result{{border:1px solid #d3aa5766;font-size:1.45rem}}{g} .result.good{{background:#143c31;color:#fbeec4;border-color:#d3aa57}}{g} .result.bad{{color:#f0aca0}}{g} .result.mt{{font-family:var(--font);font-weight:600}}
{g} .answers button{{--sx:11px;--sy:6px;--bw:2px;padding:24px 12px 12px;min-height:104px;font-size:1.22rem;line-height:1.15}}{g} .answers button span{{display:none}}{g} .answers.compact button{{min-height:66px;padding:18px 8px 8px;font-size:1.08rem}}{g} .answers:not(.compact):not(.tinted) button{{padding-top:50px;min-height:118px}}{g} .answers:not(.compact):not(.tinted) button::before{{background:var(--fan) 50% 18px/48px no-repeat,var(--pl)}}
{g} .answers button.picked{{--pl:#fbf6e6!important;--tx:#0d1413!important;--fan:{fan('8a6126')}!important;--ln:#fff;filter:drop-shadow(0 0 9px #fbeec499)}}{g} .answers:has(.picked) button:not(.picked){{opacity:.6}}{g} .answers button:disabled:not(.picked){{opacity:.45}}
{g} .buzz.wait{{background:#43201d;color:#f0aca0}}{g} .buzz.go{{background:var(--G);color:#0d1413}}
{g} .react-bar{{border-top:1px solid #d3aa57}}{g} .react-bar button,{g} .faces-pick button{{background:none}}
{g} .swatches button{{filter:saturate(.6)}}{g} .buzzers button{{background:#14241f;color:#f8efd8;border:1px solid #d3aa5759}}{g} .buzzers button.on,{g} .faces-pick .on{{background:#1c5145;border-color:#fbeec4;color:#fff}}
{g} .quip-opt{{background:#0b1514;color:#f8efd8;border:1px solid #d3aa5788;font-weight:600}}{g} .quip-opt.picked{{background:#1c4a3e;border-color:#fbeec4}}
{g} .toast{{background:#fbf6e6}}{g} .arrows button{{background:#d3aa5726;color:#f8efd8}}{g} .tl-item{{border:1px solid #d3aa5747;border-left:7px solid var(--c);font-weight:600}}
{g} .zoom button{{background:#070b0be6;color:#e9c87c;border:1px solid #d3aa57}}{g} .fav button{{font-weight:600}}
{g} .thinking .done .avatar{{box-shadow:0 0 0 2px #070b0b,0 0 0 4px #fbeec4}}{g} .timer .bar i{{background:var(--GH)}}
{g} .fb-prompt{{font-weight:400;font-size:1.35rem;color:#fbeec4}}{g} .streak-card{{background:none;border:1px solid #d3aa57;color:#e9c87c}}
{g} .banner,{g} .ph-paused{{border-radius:0;border:1px solid #d3aa57}}{g} .boot{{color:#a5b3a8}}
{g} .confetti{{opacity:.95}}
{g} body:not(.tv) :is(.hl-name,.hl-num){{font-family:var(--font);font-weight:700}}{g} .card.tight h2,{g} .hl-ph h2,{g} .art-ph h2{{font-family:var(--font);font-weight:700}}
/* party games */
{g} .pt-msg.alarm,{g} .croc-top .alarm{{color:#e9c87c}}
{g}{{--ch-w:#d3aa57;--ch-s:#1f5f50;--cr-skin:#2f6d53;--cr-gum:#1c4a38;--cr-in:#2a0d14;--cr-tongue:#8d3b48;--cr-tooth:#f6eed9;--cr-spot:#235743;--cr-bow:#0b0d0d}}
{g} .c-bow{{stroke:#d3aa57;stroke-width:4}}{g} .c-eye{{fill:#e9c87c}}{g} .croc{{filter:drop-shadow(0 1.2vh 3vh #000a)}}{g} .tooth:nth-child(1) path{{stroke:#0002}}
{g} .floor{{background:repeating-conic-gradient(from 0deg at 50% 48%,#d3aa570d 0 3deg,transparent 3deg 9deg),radial-gradient(ellipse at 50% 45%,#1b5a4955,transparent 66%);box-shadow:inset 0 0 0 .25vh #d3aa5766,inset 0 0 0 1vh transparent,inset 0 0 0 1.15vh #d3aa5733}}
{g} .pt-lamp b{{font-family:var(--disp);font-weight:400;color:#fbeec4}}{g} .pt-lamp i{{box-shadow:0 0 0 .4vh #d3aa57}}{g} .pt-lamp .on.g{{background:#3f927c;box-shadow:0 0 0 .4vh #d3aa57,0 0 5vh #3f927ccc}}{g} .pt-lamp .on.r{{background:#b3423a;box-shadow:0 0 0 .4vh #d3aa57,0 0 5vh #b3423acc}}
{g} .lanes{{background:#0b1514cc;border-color:#d3aa57}}{g} .finish{{background:repeating-conic-gradient(#e2bd6d 0 25%,#0b1514 0 50%) 0 0/1.6vw 1.6vw}}{g} .disc i{{background:conic-gradient(#d3aa57 0 25%,#16463c 0 50%,#d3aa57 0 75%,#16463c 0)}}
{g} .chair-msg,{g} .chair-grid button{{background:#0c1716f2;color:#f8efd8;border:1px solid #d3aa57;outline:1px solid #d3aa5747;outline-offset:-6px}}{g} .early .chair-msg{{background:#43201d;color:#f0aca0}}{g} .chair-msg b,{g} .run-pad b{{font-family:var(--disp);font-weight:400}}
{g} .run-pad{{background:#16463c;color:#fbeec4;box-shadow:inset 0 0 0 2px #d3aa57,inset 0 0 0 7px #16463c,inset 0 0 0 8px #d3aa5788}}{g} .run-pad.on{{background:var(--G);color:#0d1413;filter:none;box-shadow:none}}
@media(max-width:360px){{{g} .answers button{{font-size:1.05rem}}}}
'''
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../public/themes/gatsby.css'),'w').write(css)
