// Short campus posts. Their order responds to choices inside this shift only.
export const channels = ['Lab fails', 'Group projects', 'Exam week', 'Debugging']
export const posts = [
  ['@open.circuit', 'The TA said “there should be no smoke.”', 'I have a follow-up question.', 'board'],
  ['@group.of.one', 'My group at 11:58 PM', '“Can you give us edit access?”', 'cat'],
  ['@degrees.only', 'The answer key says 0.5', 'My calculator has been in radians since March.', 'calc'],
  [
    '@last.commit',
    'It worked until I showed the professor.',
    'Same laptop. Same cable. Different audience.',
    'pc',
  ],
  ['@static.load', 'Our bridge held 40 kilos.', 'Then someone put the report on it.', 'bridge'],
  ['@final.final', 'We split the project four ways.', 'I got parts 1, 2, 3 and 4.', 'pc'],
  ['@partial.credit', 'Exam says “show your work.”', 'Can I submit my search history?', 'cat'],
  ['@heisenbug', 'Fixed a bug by adding a print statement.', 'That line is structural now.', 'bridge'],
  ['@breadboard', 'Spent two hours chasing noise.', 'The scope was measuring my finger.', 'board'],
  ['@team.lead', 'Our last meeting had perfect attendance.', 'Both me and my coffee showed up.', 'cat'],
  ['@units.please', 'Found the mass of a bicycle.', 'It weighs three subway trains.', 'calc'],
  ['@no.warnings', 'One missing bracket.', 'The compiler wrote a 98-page memoir.', 'pc'],
  ['@beam.team', '“Assume the beam is rigid.”', 'Can somebody tell the beam?', 'bridge'],
  ['@lab.partner', 'My teammate just pushed to main.', 'We demo in twelve seconds.', 'board'],
  ['@eigen.cat', 'The professor says this is review.', 'I have never seen this alphabet.', 'cat'],
  ['@works.here', 'Finally got the simulation to converge.', 'I was plotting the wrong variable.', 'calc'],
  ['@magic.smoke', 'Three pages of circuit math.', 'Forgot to turn on the power supply.', 'board'],
  ['@track.changes', '4 people. 17 versions of final.pdf.', 'Nobody has the editable file.', 'pc'],
  [
    '@minor.rounding',
    'Got a negative length on the exam.',
    'Drawing the bridge backwards for partial credit.',
    'bridge',
  ],
  ['@tiny.delta', 'Our robot missed the target by 1,000×.', 'Millimeters have entered the chat.', 'calc'],
  ['@ohms.law', 'Redid the wiring six times.', 'The cat was sitting on the reset button.', 'cat'],
  [
    '@merge.conflict',
    'One person used meters. One used feet.',
    'We meet in the middle on Thursday.',
    'bridge',
  ],
  ['@closed.book', 'One sheet of notes allowed.', 'Spent six hours picking the font.', 'pc'],
  ['@firmware', 'I have no idea why that fixed it.', 'Please do not breathe near the board.', 'board'],
]
export class Loops {
  constructor() {
    this.history = []
    this.cursor = -1
    this.likes = new Set()
    this.counts = [0, 0, 0, 0]
    this.seen = [0, 0, 0, 0]
    this.total = 0
  }
  get current() {
    return this.history[this.cursor]
  }
  get liked() {
    return this.likes.has(this.cursor)
  }
  like() {
    if (this.cursor < 0) return
    const ch = this.current % 4
    if (this.liked) {
      this.likes.delete(this.cursor)
      this.counts[ch]--
    } else {
      this.likes.add(this.cursor)
      this.counts[ch]++
    }
  }
  next(dir = 1) {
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
