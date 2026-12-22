// Each index matches the clip and poster in shift/video. Every fourth
// post shares a channel. Authors, counts and classmates are fictional.
export const channels = ['Lab fails', 'Campus pets', 'Finals week', 'After hours']
export const posts = [
  [
    '@open.circuit',
    '“There should be no smoke.”',
    'The TA left us alone for 4 minutes. #lab07',
    'is the resistor supposed to be a light source',
    'put it in the report under visible results',
    'can someone check if the TA is still in the building',
  ],
  [
    '@group.of.one',
    'My group at 11:58 PM',
    'He’s the only one with edit access. #capstone',
    'already contributed more than josh',
    'put him first on the paper',
    'how do i get this keyboard layout',
  ],
  [
    '@degrees.only',
    'Replacing my blood before finals',
    'Pretty sure this counts as a fluid mechanics lab.',
    'that’s a load bearing coffee',
    'you can hear colors now',
    'where’s the uncertainty calculation',
  ],
  [
    '@zero.grip',
    '“Assume no friction.”',
    'Finally, a real use for my dynamics notes.',
    'that tire budget was my tuition',
    'my GPA taking the same corner',
    'prof said negligible air resistance too',
  ],
  [
    '@print.queue',
    'Time left 14 min',
    'It said that an hour ago. #3dprinting',
    'there’s a support missing',
    'thanks for saying this 8 hours into the print',
    'who booked the printer until graduation',
  ],
  [
    '@lab.security',
    'Footage from rack 04',
    'If anyone finds a 32 GB stick, text me.',
    'he just wants a byte',
    'bro has a whole server at home',
    'HE IS BEHIND YOU',
  ],
  [
    '@partial.credit',
    '“A little light reading.”',
    'This is the prerequisite for chapter one.',
    'open book exam in a different building',
    'calculating the load on that table',
    'why is the solutions manual a separate degree',
  ],
  [
    '@motor.ctrl',
    'Our robot recognizing a wall',
    'Only took a semester. #robotics',
    'give him his degree',
    'he moves like our progress bar',
    'can it go to my 8am',
  ],
  [
    '@breadboard',
    'I can explain the electric field',
    'I can’t explain why it’s in our dorm.',
    'new reading lamp goes hard',
    'is this on the midterm',
    'that’s obviously the group chat typing',
  ],
  [
    '@loaf.test',
    'The stress test',
    'Lab partner ate the control sample.',
    'he is doing a compression test',
    'in his defense it’s a very good sample',
    'check the yield strength of his patience',
  ],
  [
    '@waves.lab',
    'Me vs. the second page',
    'The first page just asked for my name. #finals',
    'i was still checking my student ID',
    'my calculator died at this exact moment',
    'i got 3 different answers for part a',
  ],
  [
    '@last.commit',
    'Two hours picking RGB',
    'Zero minutes writing the code.',
    'that’s a user interface contribution',
    'at least the fans are doing work',
    'red means it compiles faster',
  ],
  [
    '@hot.core',
    'Ran the simulation on my laptop',
    'Forgot the boundary conditions. #thermal',
    'let it cook',
    'is this why the dorm lost power',
    'our lab charges by the minute btw',
  ],
  [
    '@lab.partner',
    'My TA reviewing the prototype',
    'She found a critical flaw in six seconds.',
    'peer review is brutal',
    'you can see the exact moment funding gets cut',
    'give her the red pen',
  ],
  [
    '@beam.team',
    'Is the bridge stable?',
    'I sure hope the spreadsheet was in meters.',
    'did you add the weight of the bridge',
    'why would you say that now',
    'i’m taking the long way home',
  ],
  [
    '@works.here',
    'One missing bracket',
    'The compiler wrote a 98-page memoir.',
    'start at page one the rest is fan fiction',
    'did you try adding another bracket',
    'this is why my comments say sorry',
  ],
  [
    '@static.load',
    'I renamed one variable',
    'All 38 tests ran. Technically.',
    'efficient failure propagation',
    'it was named temp for a reason',
    'roll it back before the demo',
  ],
  [
    '@office.hours',
    '“Who wants to present first?”',
    'My entire group, on cue.',
    'that’s how i left my oral exam',
    'the exit velocity is impressive',
    'he transferred to business',
  ],
  [
    '@tiny.delta',
    'Just one more shot',
    'Me, two hours before an exam on oscillations.',
    'you are the oscillator now',
    'this lab requires steady hands',
    'why does the library have a minimum speed',
  ],
  [
    '@after.lab',
    'The campus outside my window',
    'I’ve been in the lab since Tuesday.',
    'the sun still works?',
    'it’s thursday btw',
    'someone bring back a funnel cake',
  ],
  [
    '@lift.drag',
    'My answer was 800 m/s',
    'It was a problem about a bicycle.',
    'i got minus three bikes',
    'partial credit for including the units',
    'tour de stratosphere',
  ],
  [
    '@pointer.cat',
    'Introducing my debugging tool',
    'It only catches moving bugs.',
    'does he take paid internships',
    'he accepts payment in tuna',
    'classic pointer issue',
  ],
  [
    '@queue.theory',
    'Everyone submitting at 11:59',
    'One server. Four thousand PDFs.',
    'the website says 17 hours remaining',
    'email it to yourself for the timestamp',
    'my file is still called untitled',
  ],
  [
    '@power.save',
    'Me after fixing one bug',
    'The other 36 can wait until morning.',
    'he’s running a background process',
    'do not wake the senior developer',
    'he knows the tests will fail',
  ],
]
export class Loops {
  constructor() {
    this.history = []
    this.cursor = -1
    this.likes = new Set()
    this.saved = new Set()
    this.savedId = null
    this.comments = new Map()
    this.counts = [0, 0, 0, 0]
    this.seen = [0, 0, 0, 0]
    this.total = 0
  }
  get current() {
    return this.savedId ?? this.history[this.cursor]
  }
  get liked() {
    return this.likes.has(this.current)
  }
  like() {
    if (this.cursor < 0) return
    const ch = this.current % 4
    if (this.liked) {
      this.likes.delete(this.current)
      this.counts[ch]--
    } else {
      this.likes.add(this.current)
      this.counts[ch]++
    }
  }
  get thread() {
    const id = this.current
    if (!this.comments.has(id)) {
      const members = ['Mara', 'Eli', 'Ravi', 'Jules', 'Isla', 'Toni', 'Ash']
      this.comments.set(
        id,
        posts[id].slice(3).map((text, j) => ({
          text,
          author: members[(id + j) % members.length],
          hearts: 6 + ((17 * (id + 1) + j * 13) % (118 - j * 39)),
          liked: false,
        })),
      )
    }
    return this.comments.get(id)
  }
  post(text) {
    const value = text.trim().slice(0, 140)
    if (!value) return false
    this.thread.unshift({ text: value, author: 'You', mine: true, hearts: 0, liked: false })
    return true
  }
  bookmark() {
    const id = this.current
    if (!this.saved.delete(id)) {
      this.saved.add(id)
    } else if (this.savedId !== null) {
      this.savedId = [...this.saved].at(-1) ?? null
    }
  }
  next(dir = 1) {
    if (this.savedId !== null) {
      const ids = [...this.saved].reverse()
      if (ids.length < 2) return false
      this.savedId = ids[(ids.indexOf(this.savedId) + dir + ids.length) % ids.length]
      return true
    }
    if (dir < 0 && this.cursor <= 0) return false
    this.cursor += dir
    if (this.cursor < this.history.length) return true
    // Prefer liked topics, give unseen topics a turn and avoid repeats.
    const recent = this.history.slice(-10)
    const scores = this.seen.map(
      (n, k) =>
        (1 + this.counts[k]) / (2 + n) +
        0.26 * Math.sqrt(Math.log(2 + this.cursor) / (1 + n)) -
        (this.history.at(-1) % 4 === k ? 0.55 : 0),
    )
    let selected = -1,
      best = -Infinity
    for (let i = 0; i < posts.length; i++) {
      const k = i % 4
      if (recent.includes(i)) continue
      const score =
        scores[k] -
        ((Math.floor(i / 4) + posts.length - (this.seen[k] % (posts.length / 4))) % (posts.length / 4)) *
          0.001
      if (score > best) {
        selected = i
        best = score
      }
    }
    this.history.push(selected)
    this.seen[selected % 4]++
    return true
  }
}
