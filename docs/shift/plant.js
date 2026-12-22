import { serverBay } from './rack.js'
import * as T from '../vendor/three.js'
import {
  group,
  box,
  round,
  ring,
  cylinder,
  glow,
  label,
  tube,
  bake,
  shade,
  texture,
  sign,
  mesh,
} from './parts.js'
import { racks, stations, rand } from './floor.js'
const ink = '#111820',
  alloy = '#435359',
  steel = '#849297',
  black = '#070d11',
  orange = '#ec7923',
  white = '#dbdfda',
  lime = '!#9aee96'
const random = rand(481)
function floorMap() {
  return texture(
    (c, w, h) => {
      c.fillStyle = '#41474a'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 256,
            y = j * 256
          c.fillStyle = '#10171c'
          c.fillRect(x, y, 256, 256)
          c.fillStyle = '#758087'
          c.fillRect(x + 2, y + 2, 252, 252)
          const v = Math.floor(random() * 12 + 60)
          c.fillStyle = 'rgb(' + v + ',' + (v + 9) + ',' + (v + 14) + ')'
          c.fillRect(x + 3, y + 3, 251, 251)
          for (const a of [12, 243])
            for (const b of [12, 243]) {
              c.beginPath()
              c.arc(x + a, y + b, 3, 0, Math.PI * 2)
              c.fillStyle = '#242e33'
              c.fill()
            }
          if (i === 2 && j % 2)
            for (let k = 0; k < 34; k++) {
              c.fillStyle = '#273033'
              c.fillRect(x + 28 + k * 6, y + 35, 3, 171)
            }
        }
      for (let n = 0; n < 46000; n++) {
        c.fillStyle = random() > 0.5 ? '#ffffff10' : '#00000012'
        c.fillRect(random() * w, random() * h, random() * 3, 1)
      }
    },
    1024,
    1024,
  )
}
// A blurred, rippled reflection uses a second camera under the steel floor.
export function reflectiveFloor(scene, camera, renderer) {
  const tex = floorMap()
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  const mirror = new T.PerspectiveCamera(),
    target = new T.WebGLRenderTarget(540, 320)
  const mat = new T.ShaderMaterial({
    uniforms: {
      metal: { value: tex },
      reflected: { value: target.texture },
      mirrorMatrix: { value: new T.Matrix4() },
      fade: { value: 1 },
    },
    vertexShader: `varying vec2 tile; varying vec2 floorPos; varying vec4 refl;uniform mat4 mirrorMatrix;
  void main(){tile=uv*vec2(4.,5.);vec4 world=modelMatrix*vec4(position,1.);floorPos=world.xz;refl=mirrorMatrix*world;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader: `uniform sampler2D metal;uniform sampler2D reflected;uniform float fade;
  varying vec2 tile;varying vec2 floorPos;varying vec4 refl;
  void main(){
    vec3 base=texture2D(metal,tile).rgb;
    vec2 d=abs(floorPos);
    float rail=abs(abs(d.x-4.32)-1.31);
    float strip=exp(-2.8*rail)*smoothstep(2.4,3.2,d.y)*(1.-smoothstep(8.7,9.3,d.y));
    vec3 spill=vec3(.015,.23,.25)*strip;
    vec3 r=vec3(0.);
    if (fade > .5){
    vec2 p=refl.xy/max(.001,refl.w)*.5+.5;
    float k=(base.g-.063)*.11;
    p+=vec2(.4*k,k);
    r=texture2D(reflected,p).rgb*.25;
    for(int i=1;i<=3;i++){
      vec2 s=vec2(.001,.004)*float(i);
      r+=(texture2D(reflected,p+s).rgb+texture2D(reflected,p-s).rgb)*.125;
    }
    }
    float fresnel=1.-normalize(cameraPosition-vec3(floorPos.x,0.,floorPos.y)).y;
    vec3 brushed=base*vec3(.24,.38,.48)+spill+min(r,vec3(1.35))*(.21+.23*fresnel);
    gl_FragColor=vec4(brushed*(.71+base.b*3.),1.);
    #include <colorspace_fragment>
  }`,
  })
  const floor = mesh(scene, new T.PlaneGeometry(23, 27), mat, 0, 0, 0)
  floor.rotation.x = -Math.PI / 2
  const dir = new T.Vector3()
  return (settings) => {
    mat.uniforms.fade.value = settings ? 1 : 0
    if (!settings) return
    floor.visible = false
    mirror.fov = camera.fov
    mirror.aspect = camera.aspect
    mirror.near = 0.04
    mirror.far = 60
    mirror.updateProjectionMatrix()
    camera.getWorldDirection(dir)
    mirror.position.copy(camera.position)
    mirror.position.y *= -1
    dir.y *= -1
    mirror.lookAt(dir.add(mirror.position))
    mirror.updateMatrixWorld()
    mat.uniforms.mirrorMatrix.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    renderer.setRenderTarget(target)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
    floor.visible = true
  }
}
// One high resolution faceplate per bank style. The handles and fibre looms
// still have depth, but the thousands of individual drive LEDs cost one plane.
function rackFace(accent) {
  const g = new T.Group()
  box(g, ink, 0, 2.095, 0, 1.55, 4.19, 0.67)
  for (const x of [-0.76, 0.76]) {
    box(g, alloy, x, 2.13, 0.345, 0.051, 4.13, 0.047)
    box(g, black, x * 0.931, 2.13, 0.39, 0.066, 4.11, 0.115)
    box(g, '!' + accent, x * 0.93, 3.81, 0.451, 0.032, 0.49, 0.017)
  }
  const faceplate = texture(
    (c, w, h) => {
      c.fillStyle = '#061115'
      c.fillRect(0, 0, w, h)
      c.font = '18px Mono'
      for (let row = 0; row < 17; row++) {
        const y = row * 80
        const color = row % 4 === 0 ? accent : '#70ffd4'
        c.fillStyle = row % 4 === 0 ? '#33444b' : '#1b292e'
        c.fillRect(1, y + 2, w - 2, 76)
        c.fillStyle = '#52656a'
        c.fillRect(1, y + 2, w - 2, 2)
        c.fillStyle = '#a1b3ac'
        c.fillText(String(17 - row).padStart(2, '0'), 20, y + 48)
        for (let j = 0; j < 8; j++) {
          const x = 56 + j * 51
          c.fillStyle = '#030a0c'
          c.fillRect(x, y + 9, 51, 62)
          c.fillStyle = '#23343a'
          c.fillRect(x + 3, y + 12, 44, 55)
          c.fillStyle = '#526366'
          c.fillRect(x + 3, y + 12, 44, 2)
          c.fillStyle = '#0a161c'
          for (let l = 0; l < 3; l++) c.fillRect(x + 9, y + 40 + l * 7, 31, 4)
          c.fillStyle = random() < 0.39 ? '#0b191d' : random() < 0.14 ? '#ff9b40' : color
          c.shadowBlur = 10
          c.shadowColor = c.fillStyle
          c.fillRect(x + 11, y + 23, 24, 7)
          c.shadowBlur = 0
        }
        c.fillStyle = color
        c.fillRect(482, y + 21, 10, 10)
        c.fillStyle = '#071015'
        c.fillRect(482, y + 43, 10, 18)
      }
    },
    512,
    1360,
  )
  for (let i = 0; i < 17; i++) {
    const y = 0.365 + i * 0.211
    for (const d of [-1, 1]) box(g, steel, d * 0.66, y, 0.426, 0.029, 0.135, 0.064)
  }
  box(g, black, 0, 3.98, 0.401, 1.34, 0.33, 0.109)
  for (let n = 0; n < 19; n++) box(g, alloy, -0.59 + n * 0.065, 3.963, 0.47, 0.045, 0.211, 0.024)
  box(g, orange, -0.62, 3.96, 0.5, 0.13, 0.24, 0.02)
  const d = accent === '#73efff' ? 1 : -1
  for (let i = 0; i < 3; i++) {
    const x = (0.26 - 0.16 * i) * d,
      y = 3.53 - 0.211 * i,
      end = 1.42 - 0.211 * i
    const spine = d * (0.56 + 0.042 * i)
    const col = i === 0 ? '#ff7821' : i === 1 ? '#097996' : accent
    tube(
      g,
      col,
      [
        [x, y, 0.43],
        [x + 0.04 * d, y - 0.05, 0.56],
        [spine, y - 0.43, 0.55],
        [spine, 2.1, 0.52],
        [spine, end - 0.07, 0.54],
        [x, end - 0.25, 0.57],
        [x - 0.16 * d, end, 0.43],
      ],
      0.017,
    )
    for (const [a, b] of [
      [x, y],
      [x - 0.16 * d, end],
    ]) {
      box(g, black, a, b, 0.448, 0.122, 0.088, 0.08)
      box(g, '!' + col, a, b + 0.039, 0.477, 0.076, 0.02, 0.018)
    }
  }
  for (const y of [1.73, 2.53]) box(g, ink, d * 0.6, y, 0.53, 0.157, 0.052, 0.091)
  bake(g)
  sign(g, faceplate, 0, 2.053, 0.418, 1.32, 3.588)
  return g
}
function serverBanks(scene, rig) {
  const panels = [rackFace('#73efff'), rackFace('#ffad56')]
  const leds = []
  for (const [idx, b] of racks.entries()) {
    shade(scene, b.x, 0.014, b.z, 6.1, 11, 1)
    box(rig, black, b.x, 2.16, b.z, b.w - 0.05, 4.32, b.d + 0.03)
    for (const k of [-1, 1]) {
      const face = group(scene, b.x + k * (b.w / 2 - 0.37), 0, b.z)
      face.rotation.y = (k * Math.PI) / 2
      for (let i = 0; i < 4; i++) {
        const q = panels[(idx + i) % 2].clone()
        q.position.x = -2.4 + 1.6 * i
        face.add(q)
        const l = glow(
          face,
          (idx + i) % 2 ? '#ff8b38' : '#34deff',
          q.position.x + 0.18,
          1.26 + random() * 1.8,
          0.51,
          1.17,
          0.19,
        )
        l.scale.y = 0.39
        leds.push(l)
      }
      box(rig, steel, b.x + (k * b.w) / 2, 4.35, b.z, 0.065, 0.09, b.d)
      box(rig, '!#a2e8de', b.x + k * (b.w / 2 + 0.011), 0.095, b.z, 0.03, 0.052, b.d - 0.31)
      for (const m of [-1, 1]) {
        const z = b.z + m * (b.d / 2 + 0.07)
        box(rig, alloy, b.x + k * 1.12, 2.1, z, 0.1, 4.22, 0.1)
        box(rig, '!#ff963f', b.x + k * 1.12, 3.62, z + 0.055 * m, 0.05, 0.89, 0.035)
      }
    }
    for (const d of [-1, 1]) {
      const f = group(scene, b.x, 0, b.z + d * (b.d / 2 + 0.075))
      if (d < 0) f.rotation.y = Math.PI
      const cap = group(f)
      box(cap, alloy, 0, 2.21, 0, 2.05, 4.13, 0.12)
      box(cap, '#202c30', 0, 2.21, 0.075, 1.93, 4.01, 0.034)
      for (let i = 0; i < 15; i++) box(cap, black, 0, 0.51 + i * 0.046, 0.107, 1.67, 0.022, 0.035)
      box(cap, orange, -0.828, 2.49, 0.114, 0.056, 1.86, 0.02)
      box(cap, black, 0.77, 1.55, 0.14, 0.074, 0.43, 0.09)
      for (let i = 0; i < 7; i++) box(cap, steel, -0.62 + i * 0.206, 4.01, 0.112, 0.12, 0.021, 0.01)
      bake(cap)
      label(f, 'R' + (idx + 1), '#cdd7c8', 0.008, 2.73, 0.125, 1.43, 1.22)
      label(f, 'BIT  /  5T', '#a0beb9', 0, 1.78, 0.125, 1.26, 0.24, '', 'Mono')
      label(f, '⚠  480 V', '#261b0e', 0.38, 1.435, 0.13, 0.62, 0.193, '#eda443', 'Mono')
    }
    for (let i = 0; i < 6; i++)
      tube(
        rig,
        i % 3 === 0 ? orange : ink,
        [
          [b.x + 1, 4.3, b.z + i * 0.155 - 0.48],
          [b.x + 0.4, 5.08, b.z + i * 0.155 - 0.4],
          [b.x - 0.6, 4.8, b.z + i * 0.132],
          [b.x - 1.6, 5.52, b.z + i * 0.13],
        ],
        0.046,
      )
  }
  return (t) =>
    leds.forEach((g, i) => (g.material.opacity = 0.11 + 0.31 * Math.max(0, Math.sin(t * 4 + i * 29))))
}
function industrialShell(scene, s) {
  box(s, black, 0, 6.28, 0, 22.4, 0.4, 26)
  for (let i = -5; i <= 5; i++) {
    const z = i * 2.35
    box(s, '#202b30', 0, 5.8, z, 21, 0.36, 0.19)
    box(s, alloy, 0, 5.62, z, 21, 0.046, 0.33)
    for (let n = -3; n <= 3; n++) {
      box(s, steel, n * 3, 5.5, z, 0.1, 0.38, 0.26)
      box(s, alloy, n * 3, 5.32, z, 0.29, 0.035, 0.28)
    }
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = (0.45 + i * 0.165) * d,
        y = 5.1 + 0.05 * (i % 3)
      const q = cylinder(s, [orange, '#343c42', steel, black, alloy, orange, ink][i], x, y, 0, 0.077, 25, 10)
      q.rotation.x = Math.PI / 2
    }
    for (let k = 0; k < 8; k++) {
      const x = d * (6.62 + 0.23 * k)
      box(s, k % 3 ? alloy : '#5d4224', x, 5.22, 0, 0.178, 0.134, 25)
    }
    for (const z of [-10.2, -4.75, 0, 4.75, 10.2]) {
      for (let i = 0; i < 3; i++) {
        const dz = z + i * 0.112
        tube(
          s,
          i === 1 ? '#864b22' : black,
          [
            [d * 1.54, 5.6, dz],
            [d * 2.19, 4.94, dz],
            [d * 3.06, 4.65 + i * 0.093, dz],
            [d * 5.71, 5.76, dz],
          ],
          0.038,
        )
      }
    }
    for (let k = 0; k < 2; k++) {
      const wall = group(s, k ? 10.6 * d : 0, 0, k ? 0 : 12.61 * d)
      if (k) wall.rotation.y = (-d * Math.PI) / 2
      else if (d === 1) wall.rotation.y = Math.PI
      box(wall, ink, 0, 3, -0.25, 26.2, 6.2, 0.34)
      for (let j = -6; j <= 6; j++) {
        const x = j * 2
        box(wall, '#344248', x, 2.64, 0.01, 1.956, 5.28, 0.13)
        box(wall, alloy, x + 0.94, 2.64, 0.105, 0.108, 5.32, 0.19)
        box(wall, '#192429', x, 1.02, 0.094, 1.87, 1.16, 0.045)
        box(wall, orange, x, 1.68, 0.112, 1.91, 0.068, 0.025)
        if (Math.abs(j) > 1) {
          box(wall, black, x, 3.66, 0.151, 1.63, 1.39, 0.1)
          for (let i = 0; i < 9; i++) box(wall, '#526063', x, 3.03 + 0.154 * i, 0.22, 1.58, 0.04, 0.17)
        }
      }
      for (const j of [0, 1, 2]) {
        const pipe = cylinder(wall, [steel, alloy, orange][j], 0, 4.84 + 0.23 * j, 0.32, 0.107, 24, 12)
        pipe.rotation.z = Math.PI / 2
      }
      for (const j of [-7, -3.3, 3.3, 7]) {
        box(wall, black, j, 2.6, 0.298, 0.42, 5.2, 0.43)
        box(wall, '!#a6ddd8', j, 2.6, 0.521, 0.096, 2.1, 0.033)
      }
      for (const j of [0, 1]) box(wall, alloy, 0, 0.19 + j * 0.155, 0.24, 24, 0.083, 0.177)
    }
    for (const z of [-9, -3, 3, 9]) {
      for (const x of [2.26, 6.76]) {
        box(s, ink, x * d, 4.94, z, 0.49, 0.226, 3.42)
        box(s, steel, x * d, 4.834, z, 0.37, 0.056, 3.32)
        box(s, x === 2.26 ? '!#fff6d7' : '!#afd9de', x * d, 4.796, z, 0.246, 0.04, 3.14)
        glow(scene, x === 2.26 ? '#fff5ce' : '#a2fffe', x * d, 4.77, z, 4.9, 0.37)
        shade(scene, x * d, 0.01, z, 4.1, 6, 0.22, x === 2.26 ? '#fde5ae' : '#ccfeff', true)
      }
    }
    for (const i of [1, -1]) {
      box(s, '#a8a785', d * 2.72, 0.012, i * 5.92, 0.057, 0.012, 7.14)
      box(s, '#a8a785', d * 6, 0.012, i * 5.92, 0.057, 0.012, 7.14)
      box(s, '#a8a785', d * 5.94, 0.012, i * 2.18, 7.06, 0.012, 0.057)
      for (let j = 0; j < 15; j++) {
        box(s, '#bd802c', d * (2.9 + j * 0.217), 0.019, i * 2.416, 0.132, 0.015, 0.25).rotation.y = 0.38
      }
    }
  }
  for (const z of [-8, -4, 0, 4, 8]) {
    box(s, black, 0, 5.22, z, 3.2, 0.106, 0.23)
    box(s, '!#ffd98c', 0, 5.152, z, 2.77, 0.035, 0.079)
  }
  for (let i = -23; i <= 23; i++) {
    if (Math.abs(i) < 4) continue
    for (const d of [1, -1]) box(s, '#adada0', 1.8 * d, 0.012, i * 0.415, 0.041, 0.013, 0.192)
  }
}
function servicePoint(scene, a) {
  const p = group(scene, a.x, 0, a.z)
  const rotors = []
  p.rotation.y = a.yaw
  const c = a.color,
    frame = group(p)
  box(frame, '#293337', 0, 2.32, -0.32, 5.44, 4.64, 0.62)
  box(frame, ink, 0, 2.19, 0.03, 4.5, 4.36, 0.175)
  box(frame, '#3b4548', 0, 2.26, 0.096, 3.81, 3.96, 0.13)
  box(frame, black, 0, 3.375, 0.192, 3.78, 1.054, 0.129)
  box(frame, '!' + c, 0, 4.094, 0.25, 3.78, 0.157, 0.13)
  for (const k of [-1, 1]) {
    box(frame, alloy, k * 2.11, 2.15, 0.22, 0.21, 4.31, 0.29)
    box(frame, '!' + c, k * 2.115, 2.6, 0.387, 0.058, 3.02, 0.054)
    for (let j = 0; j < 5; j++)
      box(frame, black, 2.11 * k, 0.345 + j * 0.155, 0.401, 0.19, 0.09, 0.04).rotation.z = 0.34
    for (let i = 0; i < 4; i++)
      cylinder(frame, [ink, steel, c, alloy][i], k * (2.51 + i * 0.19), 2.3, -0.11, 0.072, 4.76, 10)
    const f = group(frame, k * 1.341, 1.946, 0.223)
    if (a.id === 2 || a.id === 1) {
      cylinder(f, black, 0, 0, 0.03, 0.456, 0.15, 28).rotation.x = Math.PI / 2
      ring(f, steel, 0, 0, 0.105, 0.432, 0.034)
      ring(f, '!' + c, 0, 0, 0.138, 0.371, 0.011)
      const rotor = group(p, k * 1.341, 1.946, 0.223)
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        box(
          rotor,
          i % 2 ? alloy : '#62737a',
          0.2 * Math.sin(angle),
          0.2 * Math.cos(angle),
          0.125,
          0.125,
          0.31,
          0.033,
        ).rotation.z = 0.26 - angle
      }
      rotors.push(bake(rotor))
      for (let j = -2; j <= 2; j++) {
        box(f, ink, 0, j * 0.126, 0.18, Math.sqrt(0.406 ** 2 - (j * 0.126) ** 2) * 2, 0.012, 0.018)
      }
      cylinder(f, steel, 0, 0, 0.143, 0.09, 0.094).rotation.x = Math.PI / 2
    } else {
      for (let i = 0; i < 9; i++) {
        box(f, black, 0, -0.413 + i * 0.107, 0.055, 0.8, 0.088, 0.05)
        box(f, '!' + c, 0.3, -0.413 + i * 0.107, 0.11, 0.061, 0.022, 0.029)
      }
    }
    for (let i = 0; i < 9; i++) box(frame, ink, 1.316 * k, 0.45 + i * 0.094, 0.21, 0.87, 0.046, 0.113)
    tube(
      frame,
      k > 0 ? c : ink,
      [
        [k * 0.55, 1.29, 0.257],
        [k * 0.82, 0.56, 0.56],
        [k * 1.06, 0.58, 0.47],
        [k * 1.22, 1.24, 0.28],
      ],
      0.049,
    )
  }
  if (a.id !== 3) {
    round(frame, '#181e22', 0, 1.855, 0.247, 1.659, 1.271, 0.47, 0.09)
    box(frame, steel, 0, 1.895, 0.476, 1.53, 1.03, 0.095)
    box(frame, black, 0, 1.895, 0.525, 1.423, 0.949, 0.03)
    box(frame, ink, 0, 1.208, 0.49, 1.71, 0.13, 0.756).rotation.x = 0.12
    for (let i = 0; i < 7; i++)
      box(frame, i === 6 ? orange : steel, -0.568 + i * 0.192, 1.288, 0.644, 0.122, 0.082, 0.14)
  }
  for (let i = 0; i < 13; i++)
    box(frame, c, (i - 6) * 0.257, 0.019, 1.33, 0.142, 0.019, 0.34).rotation.y = -0.428
  bake(frame)
  label(p, a.tag, '#171b1b', -1.341, 3.369, 0.265, 0.919, 0.89, c)
  label(p, a.name.toUpperCase(), '#e8eedf', 0.489, 3.367, 0.277, 2.477, 0.741)
  const servers = a.id === 3 ? serverBay(p) : null
  const canvas = texture(() => {}, 512, 320)
  if (a.id !== 3) sign(p, canvas, 0, 1.895, 0.553, 1.288, 0.804)
  const lamp = glow(p, c, 0, 3.988, 0.36, 5, 0.57)
  shade(p, 0, 0.017, 0.842, 4.2, 2.81, 0.42, c, true)
  const led = box(p, '!' + c, 0, 1.518, 0.57, 1.29, 0.04, 0.03)
  let prev,
    last = 0,
    speed = 0
  return (t, status, s) => {
    const dt = Math.min(0.09, t - last)
    last = t
    speed += ((status === 2 ? 10 : status === 3 ? 4 : 0.34) - speed) * dt * 3
    rotors.forEach((v, i) => {
      v.rotation.z += dt * speed * (i ? -1 : 1)
    })
    lamp.material.color.set(status === 2 ? '#64ffa9' : c)
    if (servers) servers(t, s)
    lamp.material.opacity = status === 1 ? 0.74 + 0.21 * Math.sin(t * 4) : status === 2 ? 0.71 : 0.32
    led.visible = !servers && status === 1 && Math.sin(t * 6) > 0
    if (prev === status) return
    prev = status
    const ctx = canvas.image.getContext('2d')
    ctx.fillStyle = '#091419'
    ctx.fillRect(0, 0, 512, 320)
    ctx.fillStyle = status === 2 ? '#9dfdae' : c
    ctx.font = '25px Mono'
    ctx.fillText('BIT-5T   /   NODE ' + a.tag, 30, 51)
    ctx.font = '98px Head'
    ctx.fillText(['STANDBY', 'SERVICE', 'ONLINE', 'REMOTE'][status], 26, 179)
    ctx.font = '28px Mono'
    ctx.fillText(status === 1 ? 'E  /  INTERACT' : 'OPS   •   MANUAL', 30, 250)
    canvas.needsUpdate = true
  }
}
export function plant(scene) {
  const s = group(scene)
  industrialShell(scene, s)
  const blink = serverBanks(scene, s)
  bake(s)
  const points = stations.map((a) => servicePoint(scene, a))
  return (t, status, s) => {
    blink(t)
    points.forEach((update, i) => update(t, status[i], s))
  }
}
