import { posts, channels } from './loops.js'
import { play } from './audio.js'

const paths = {
  heart:
    'M12 21C9 18.6 1.8 14.4 1.8 8.5A5.6 5.6 0 0 1 12 5.3a5.6 5.6 0 0 1 10.2 3.2C22.2 14.4 15 18.6 12 21Z',
  chat: 'M12 2C5.9 2 1.7 5.7 1.7 10.9c0 3.6 2 6.3 5.5 7.8L7 22.2c4.2-.8 15.3-3.1 15.3-11.3C22.3 5.7 18.1 2 12 2ZM6 10v2h2v-2zm5 0v2h2v-2zm5 0v2h2v-2z',
  save: 'M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17L5 22Z',
  play: 'M6 3L21 12L6 21Z',
  down: 'm4 8 8 8 8-8-2-2-6 6-6-6Z',
  music: 'M9 5V17a4 3.6 0 1 0 2 3V9l9-2v7a4 3.6 0 1 0 2 3V2Z',
  mute: 'M2 9h4l6-5v16l-6-5H2zm13 1 1.5-1.5L19 11l2.5-2.5L23 10l-2.5 2.5L23 15l-1.5 1.5L19 14l-2.5 2.5L15 15l2.5-2.5Z',
  sound:
    'M2 9h4l6-5v16l-6-5H2zm12-1 1.5-1.5q6 5.5 0 11L14 16q4-4 0-8Zm3.2-3L19 3.5q9 8.5 0 17L17.2 19q7.5-6.9 0-14Z',
  send: 'M11 22V6l-7 7-1.7-1.7L12 1.6l9.7 9.7L20 13l-7-7v16Z',
}
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="' +
  paths[name] +
  '"/></svg>'
const tracks = [
  'Short Circuit',
  'Piano Lab',
  'Extra Shot',
  'Night Drive',
  'Layer 07',
  'Byte Size',
  'Office Hours',
  'Room Tone',
]
const button = (name, label, content, attr = '') =>
  `<button data-reel="${name}" aria-label="${label}" ${attr}>${content}</button>`
const likeCount = (loops) =>
  (116 + ((loops.current * 641 + 763) % 3769) + Number(loops.liked)).toLocaleString('en-US')

export function reel(loops, dir) {
  const id = loops.current,
    [handle, title, caption] = posts[id],
    saved = loops.savedId !== null
  return `<section class="reel ${dir < 0 ? 'back' : dir > 0 ? 'ahead' : ''}" aria-label="${channels[id % 4]}">
  <video src="shift/video/${id}.mp4" poster="shift/video/${id}.jpg" muted autoplay playsinline loop preload="auto" disablepictureinpicture aria-label="${title}"></video>
  <div class="feedBar">
   ${button('home', 'For You', 'For You', 'aria-pressed="' + !saved + '"')}
   ${button('library', 'Saved clips', 'Saved', 'aria-pressed="' + saved + '"')}
   ${button('volume', 'Unmute video', icon('mute'))}
  </div>
  <strong class="hook">${title}</strong>
  <div class="byline"><b>${handle}</b><p>${caption}</p><small>${icon('music')} ${tracks[id % 8]} · Lab 07</small></div>
  <aside class="rail">
   <div class="profile" style="--hue:${(id * 65 + 341) % 360}">${handle[1].toUpperCase()}</div>
   ${button('like', 'Like video', icon('heart') + '<span>' + likeCount(loops) + '</span>', 'aria-pressed="' + loops.liked + '"')}
   ${button('comments', 'Read comments', icon('chat') + '<span>' + loops.thread.length + '</span>')}
   ${button('save', 'Save video', icon('save') + '<span>' + (loops.saved.has(id) ? 'Saved' : 'Save') + '</span>', 'aria-pressed="' + loops.saved.has(id) + '"')}
   <button data-action="more" aria-label="Next video">${icon('down')}<span>Next</span></button>
  </aside>
  <div class="mediaState" hidden>${icon('play')}</div>
  <div class="reelHint" hidden></div>
  <div class="scrub"><i></i></div>
  <section class="comments" hidden aria-label="Comments">
    <div><b></b>${button('hideComments', 'Close comments', '×')}</div>
    <ul></ul>
    <form><input type="text" aria-label="Your comment" maxlength="140" placeholder="Comment in this shift…" autocomplete="off"><button type="submit" aria-label="Post comment">${icon('send')}</button></form>
  </section>
 </section>`
}

let audible = false
export function silenceClips() {
  audible = false
}
export function attachReel(root, game) {
  const find = (s) => root.querySelector(s),
    control = (k) => find('[data-reel="' + k + '"]')
  const loops = game.loops,
    video = find('video'),
    drawer = find('.comments'),
    input = find('.comments input')
  const frame = find('.reel'),
    hintBox = find('.reelHint'),
    progress = find('.scrub i')
  const id = loops.current
  function current() {
    return frame.isConnected && game.phone?.screen === 'clip' && loops.current === id
  }
  let feedback,
    tap,
    lastTap = -Infinity
  function hint(msg) {
    hintBox.textContent = msg
    hintBox.hidden = false
    clearTimeout(feedback)
    feedback = setTimeout(() => (hintBox.hidden = true), 1500)
  }
  function volume() {
    video.muted = !audible
    control('volume').innerHTML = icon(audible ? 'sound' : 'mute')
    control('volume').setAttribute('aria-label', audible ? 'Mute video' : 'Unmute video')
  }
  function start() {
    volume()
    video.play().catch((err) => {
      if (!current() || err.name === 'AbortError') return
      if (!video.muted) {
        audible = false
        volume()
        video.play().catch(() => hint('Tap to play'))
      } else hint('Tap to play')
    })
  }
  video.volume = 0.42
  video.addEventListener('error', () => hint('Video unavailable · swipe up'))
  video.addEventListener('pause', () => (find('.mediaState').hidden = false))
  video.addEventListener('playing', () => (find('.mediaState').hidden = true))
  video.addEventListener('timeupdate', () => {
    progress.style.transform = 'scaleX(' + (video.currentTime / video.duration || 0) + ')'
  })
  const like = () => {
    loops.like()
    control('like').setAttribute('aria-pressed', String(loops.liked))
    control('like').querySelector('span').textContent = likeCount(loops)
    if (loops.liked) play('heart')
  }
  function showComments() {
    const list = find('.comments ul')
    find('.comments b').textContent = loops.thread.length + ' comments'
    control('comments').querySelector('span').textContent = loops.thread.length
    list.replaceChildren()
    for (const [i, c] of loops.thread.entries()) {
      const row = document.createElement('li')
      row.innerHTML = `<i style="--hue:${(c.author.charCodeAt(0) * 35) % 360}">${c.author[0]}</i><div><b>${c.author}</b><p></p>${c.mine ? button('remove', 'Delete your comment', 'Delete') : button('reply', 'Reply to ' + c.author, 'Reply')}</div>${button('react', 'Like comment', icon('heart') + '<span>' + (c.hearts + Number(c.liked)) + '</span>', 'aria-pressed="' + c.liked + '"')}`
      row.querySelector('p').textContent = c.text
      row.querySelector('[data-reel=react]').onclick = () => {
        c.liked = !c.liked
        showComments()
      }
      if (c.mine)
        row.querySelector('[data-reel=remove]').onclick = () => {
          loops.thread.splice(i, 1)
          showComments()
        }
      else
        row.querySelector('[data-reel=reply]').onclick = () => {
          input.value = '@' + c.author + ' '
          input.focus()
        }
      list.append(row)
    }
    drawer.hidden = false
  }
  find('.comments form').onsubmit = (e) => {
    e.preventDefault()
    if (!current() || !loops.post(input.value)) return
    input.value = ''
    input.blur()
    showComments()
    find('.comments ul').scrollTop = 0
    play('click')
  }
  frame.addEventListener('click', (e) => {
    const name = e.target.closest('[data-reel]')?.dataset.reel
    if (!name || !current()) return
    if (name !== 'volume') game.engage()
    switch (name) {
      case 'like':
        like()
        break
      case 'comments':
        showComments()
        break
      case 'hideComments':
        drawer.hidden = true
        break
      case 'save': {
        loops.bookmark()
        const saved = loops.saved.has(id)
        control('save').setAttribute('aria-pressed', String(saved))
        control('save').querySelector('span').textContent = saved ? 'Saved' : 'Save'
        hint(saved ? 'Saved for this shift' : 'Removed from Saved')
        break
      }
      case 'library':
        if (!loops.saved.size) hint('Tap the bookmark to save a clip')
        else loops.savedId = [...loops.saved].at(-1)
        break
      case 'home':
        loops.savedId = null
        break
      case 'volume':
        audible = !audible
        volume()
        if (video.paused) start()
        break
    }
  })
  start()
  return {
    tap() {
      const t = performance.now()
      if (t - lastTap < 300) {
        clearTimeout(tap)
        lastTap = -Infinity
        game.engage()
        if (!loops.liked) like()
        const heart = document.createElement('div')
        heart.className = 'popHeart'
        heart.innerHTML = icon('heart')
        frame.querySelector('.popHeart')?.remove()
        frame.append(heart)
        heart.onanimationend = () => heart.remove()
      } else {
        lastTap = t
        tap = setTimeout(() => {
          if (current() && drawer.hidden) {
            if (video.paused) start()
            else video.pause()
          }
        }, 300)
      }
    },
    pause() {
      clearTimeout(tap)
      const resume = !video.paused
      video.pause()
      return resume ? start : null
    },
    dispose() {
      clearTimeout(tap)
      clearTimeout(feedback)
      video.pause()
      video.removeAttribute('src')
      video.load()
    },
  }
}
