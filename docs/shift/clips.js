import { posts, channels } from './loops.js'

const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const sticker = (x, y, text, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle})"><rect x="-45" y="-13" width="90" height="26" rx="4" fill="#ffef82"/><text y="5" font-size="13">${text}</text></g>`
const stripe =
  '<path d="M0 198H320M0 228H320M0 258H320M40 171L0 250M105 171L91 260M160 171V260M215 171L229 260M280 171L320 250" stroke="#fff" opacity=".14" fill="none"/>'
const art = {
  board: `<g transform="translate(0 15)">
 ${stripe}
 <ellipse cx="157" cy="217" rx="135" ry="16" fill="#172043" opacity=".45"/>
 <path d="M56 116H264L303 176V199H19V176Z" fill="#c7c7cc" stroke="#201935" stroke-width="5"/>
 <path d="M56 116H264L303 176H19Z" fill="#fff3cd" stroke="#201935" stroke-width="4"/>
 <path d="M57 121H262M43 149H276" stroke="#e45144" stroke-width="3"/>
 ${repeat(5, (y) => repeat(19, (x) => `<rect x="${61 + x * 10.6 + (x - 9) * y * 0.8}" y="${125 + y * 10.9}" width="5" height="3.3" rx="1" fill="#555061"/>`))}
 <g fill="none" stroke="#251931" stroke-width="9">
 <path d="M80 159Q18 7 110 75T184 153" stroke="#e4503e"/><path d="M155 156Q132 70 230 75T261 140" stroke="#4e58bb"/>
 <path d="M112 140V82M135 139V82" stroke="#837579" stroke-width="5"/></g>
 <path d="M96 99V76A27 27 0 0 1 150 76V99H155V109H91V99Z" fill="#f04938" stroke="#221a32" stroke-width="4"/>
 <circle class="blinkLight" cx="123" cy="81" r="52" fill="#ffe075" opacity=".5"/><path d="M107 80Q107 60 124 59" stroke="#fff5a8" stroke-width="7" stroke-linecap="round" fill="none"/>
 <rect x="176" y="130" width="52" height="25" rx="5" fill="#312e43"/>
 <g class="smoke" fill="#fffaf1"><circle cx="197" cy="111" r="11"/><circle cx="184" cy="91" r="15"/><circle cx="210" cy="65" r="23"/><circle cx="187" cy="39" r="18"/></g>
 ${sticker(238, 199, 'LAB 04', -6)}</g>`,
  cat: `<circle cx="160" cy="114" r="115" fill="#ffe47f"/>
 <path d="M17 220H304V249H17Z" fill="#aa624e" stroke="#202036" stroke-width="5"/>
 <g class="bob" stroke="#2b2132" stroke-width="5" stroke-linejoin="round">
 <path d="M65 87L53 15L114 48Q150 32 191 48L249 15L242 89C286 226 13 218 65 87Z" fill="#ffaf57"/>
 <path d="M72 69L68 38L99 57M202 57L234 38L230 69" fill="#ff7c70" stroke="none"/>
 <path d="M133 45L137 65M153 43V71M175 45L171 65" stroke="#e0712b" stroke-width="10" stroke-linecap="round"/>
 <path d="M85 97H122M180 97H217M134 121Q142 133 152 119Q164 133 173 121" fill="none" stroke-linecap="round"/>
 <path d="M140 107H164L152 117Z" fill="#452133"/>
 <path d="M90 119L30 105M85 130L23 134M217 119L277 105M222 130L284 134" stroke-width="3"/>
 <path d="M97 103V113M202 103V113" stroke="#87cbff" stroke-width="8"/>
 </g>
 <path d="M62 145Q62 135 73 135H222L232 223H72Z" fill="#686490" stroke="#231f32" stroke-width="5"/>
 <rect x="43" y="217" width="208" height="10" rx="4" fill="#9696bf" stroke="#231f32" stroke-width="4"/>
 ${sticker(145, 176, 'SEND HELP', -6)}
 <path d="M249 174H288V220H249ZM288 181Q313 183 309 197Q304 208 288 206Z" fill="#fff6d8" stroke="#362135" stroke-width="4"/>
 <path d="M258 204H279M258 192H279" stroke="#f87143" stroke-width="7"/>
 <path class="smoke" d="M264 167Q272 155 262 140T266 116M281 164Q289 155 279 140T283 116" stroke="#fff" stroke-width="5" fill="none"/>`,
  calc: `<g transform="translate(56 12) rotate(-6 105 122)"><rect x="0" y="8" width="211" height="229" rx="23" fill="#151533"/>
 <rect width="211" height="227" rx="21" fill="#514969" stroke="#231f35" stroke-width="5"/>
 <rect x="16" y="20" width="179" height="68" rx="8" fill="#c6e8aa" stroke="#1b1b2b" stroke-width="5"/>
 <text x="54" y="41" font-size="12">sin(30)</text><text x="106" y="70" font-size="24" class="blinkLight">−0.988</text>
 ${repeat(15, (i) => `<g transform="translate(${18 + (i % 5) * 36} ${102 + Math.floor(i / 5) * 37})"><rect y="4" width="30" height="28" rx="6" fill="#26223a"/><rect width="30" height="28" rx="6" fill="${i % 5 === 4 ? '#ff8b4d' : '#fff6dc'}"/><text x="15" y="20" font-size="15">${['7', '8', '9', '÷', 'AC', '4', '5', '6', '×', '−', '1', '2', '3', '+', '='][i]}</text></g>`)}
 </g><g class="bob">${sticker(254, 51, 'RAD?!', 11)}</g>`,
  pc: `<ellipse cx="159" cy="222" rx="140" ry="16" fill="#171438" opacity=".35"/>
 <path d="M46 190L57 34Q58 20 74 20H249Q262 20 263 34L274 190Z" fill="#c7cde5" stroke="#211a35" stroke-width="5"/>
 <rect x="69" y="34" width="181" height="139" rx="7" fill="#1e2147"/>
 <path d="M46 183H274L302 211V219H18V211Z" fill="#bcbad9" stroke="#231f39" stroke-width="5"/>
 <path d="M36 210H285" stroke="#53497a" stroke-width="4"/>
 <text x="160" y="79" style="fill:#ffb479" font-size="18">COMPILING…</text><rect x="86" y="101" width="147" height="18" rx="2" fill="#635a87"/>
 <rect class="loadBar" x="86" y="101" width="142" height="18" rx="2" fill="#93f3bb"/>
 <text class="blinkLight" x="160" y="148" font-size="18" style="fill:white">99%</text>
 <g class="bob">${sticker(248, 184, '03:47 AM', 12)}</g>`,
  bridge: `<circle cx="155" cy="128" r="108" fill="#ffdc67"/>
 <path d="M0 147Q54 111 111 159T234 142T320 147V240H0Z" fill="#574b8e"/>
 <path d="M0 189L320 189V260H0Z" fill="#3195aa"/>
 <path d="M4 210Q24 225 44 210T84 210T124 210T164 210T204 210T244 210T284 210T324 210" fill="none" stroke="#baf4ea" stroke-width="4"/>
 <path d="M0 137H59V236H0M320 137H261V236H320" fill="#3a374e"/>
 <g class="bend"><path d="M35 135H285M35 133L75 87L119 135L161 87L202 135L245 87L285 135M75 87H245" fill="none" stroke="#822f26" stroke-width="9" stroke-linejoin="round"/>
 <path d="M35 131H285" stroke="#fd8556" stroke-width="10"/>
 <rect x="111" y="37" width="100" height="55" rx="9" fill="#302943" stroke="#17142f" stroke-width="4"/>
 <text x="161" y="72" style="fill:#ffedc5" font-size="21">40 kg</text></g>
 <g class="bob">${sticker(67, 50, 'F = ma', -10)}</g>`,
}
const colors = { cat: '#795bed', board: '#fa8846', bridge: '#e56979', pc: '#9271e5', calc: '#47c0ab' }
export function reel(feed, direction) {
  const [handle, hook, joke, key] = posts[feed.current]
  return `<article class="reel ${direction < 0 ? 'back' : 'up'}" style="--post:${colors[key]}">
 <div class="author"><b>${handle}</b> • ${feed.counts[feed.current % 4] && !feed.liked ? 'Liked topic · ' : ''}${channels[feed.current % 4]}</div>
 <strong>${hook}</strong>
 <svg aria-hidden="true" viewBox="0 0 320 260">${art[key]}</svg>
 <p>${joke}</p>
 <div class="reactions"><button data-action="like" aria-label="Like post" aria-pressed="${feed.liked}">♥ <span>${13 + ((feed.current * 23) % 81)}k</span></button><span>↑ Swipe or scroll</span>
 <button data-action="prevClip" aria-label="Previous post" ${feed.cursor < 1 ? 'disabled' : ''}>↑</button>
 <button data-action="more" aria-label="Next post">↓</button></div>
 </article>`
}
