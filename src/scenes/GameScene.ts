import Phaser from 'phaser'
import { CameraFx } from '../engine/cameraFx'

export class GameScene extends Phaser.Scene {
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  keys!: { [k: string]: Phaser.Input.Keyboard.Key }
  boat!: Phaser.Physics.Arcade.Sprite
  bubbles!: Phaser.Physics.Arcade.Group
  fish!: Phaser.Physics.Arcade.Group
  lastShot = 0
  fx!: CameraFx

  constructor() { super('Game') }

  preload() {}

  create() {
    // Make simple textures so we don't need asset files
    this.makeBoatTexture()
    this.makeBubbleTexture()
    this.makeFishTexture()

    // Ocean backdrop
    this.add.rectangle(0, 0, this.scale.width * 2, this.scale.height * 2, 0x8fd3ff).setOrigin(0)
    const wave = this.add.graphics()
    wave.lineStyle(2, 0xffffff, 0.3)
    for (let y = 40; y < this.scale.height; y += 40) {
      wave.beginPath()
      wave.moveTo(0, y)
      for (let x = 0; x <= this.scale.width; x += 20) wave.lineTo(x, y + Math.sin(x * 0.05) * 4)
      wave.strokePath()
    }

    this.fx = new CameraFx(this)

    this.cursors = this.input.keyboard.createCursorKeys()
    this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE') as any

    this.boat = this.physics.add.sprite(this.scale.width / 2, this.scale.height / 2, 'boat')
    this.boat.setDrag(500, 500).setMaxVelocity(220, 220).setDepth(10)

    this.bubbles = this.physics.add.group({ classType: Phaser.Physics.Arcade.Image, maxSize: 200 })
    this.fish = this.physics.add.group({ classType: Phaser.Physics.Arcade.Image, maxSize: 80 })

    // Spawn some friendly-looking fish
    this.time.addEvent({ delay: 800, loop: true, callback: () => this.spawnFish() })

    // Collisions
    this.physics.add.overlap(this.bubbles, this.fish, (bubble: any, fish: any) => {
      bubble.disableBody(true, true)
      this.popFish(fish)
    })

    // Keep boat on screen
    this.boat.setCollideWorldBounds(true)

    // UI text
    this.add.text(12, 10, 'Tiny Tides — Arrow/WASD to move, Space to bubble', { fontFamily: 'system-ui, sans-serif', fontSize: '16px', color: '#083344' }).setScrollFactor(0)
  }

  update(time: number, dt: number) {
    this.handleMove(dt)

    if (time - this.lastShot > 260) {
      this.shoot()
      this.lastShot = time
    }

    // Enemies gently steer toward player
    this.fish.children.iterate((f: any) => {
      if (!f?.active) return
      const angle = Phaser.Math.Angle.Between(f.x, f.y, this.boat.x, this.boat.y)
      const speed = 40 + f.getData('speed')
      f.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed)
    })
  }

  handleMove(dt: number) {
    const accel = 600
    const vx = (this.keys.A.isDown || this.cursors.left?.isDown) ? -accel : (this.keys.D.isDown || this.cursors.right?.isDown) ? accel : 0
    const vy = (this.keys.W.isDown || this.cursors.up?.isDown) ? -accel : (this.keys.S.isDown || this.cursors.down?.isDown) ? accel : 0
    this.boat.setAcceleration(vx, vy)

    // Cute tilt
    this.boat.setAngle(Phaser.Math.Clamp(vx * 0.04, -10, 10))
  }

  shoot() {
    const b: Phaser.Physics.Arcade.Image = this.bubbles.get(this.boat.x, this.boat.y - 12, 'bubble') as any
    if (!b) return
    b.setActive(true).setVisible(true)
    b.setCircle(8)
    b.setVelocity(0, -260)
    b.setDepth(9)
    // Auto-despawn
    this.time.delayedCall(2200, () => b.disableBody(true, true))
  }

  spawnFish() {
    const edge = Phaser.Math.Between(0, 3)
    const x = edge === 0 ? -20 : edge === 1 ? this.scale.width + 20 : Phaser.Math.Between(0, this.scale.width)
    const y = edge === 2 ? -20 : edge === 3 ? this.scale.height + 20 : Phaser.Math.Between(0, this.scale.height)
    const f: Phaser.Physics.Arcade.Image = this.fish.get(x, y, 'fish') as any
    if (!f) return
    f.setActive(true).setVisible(true).setDepth(5)
    f.setData('speed', Phaser.Math.Between(20, 80))
    f.setCircle(10)
  }

  popFish(f: Phaser.Physics.Arcade.Image) {
    // Bubble pop particles
    const p = this.add.particles(0, 0, 'bubble', {
      x: f.x, y: f.y, speed: { min: 30, max: 90 }, lifespan: 400, quantity: 8, scale: { start: 1, end: 0 }, rotate: { min: 0, max: 180 }
    })
    this.time.delayedCall(300, () => p.destroy())

    f.disableBody(true, true)
    this.fx.shake(0.003, 120)
  }

  makeBoatTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false })
    g.fillStyle(0x8b5e3c, 1)
    g.fillRoundedRect(0, 0, 40, 16, 6)
    g.fillStyle(0xffffff, 1)
    g.fillTriangle(20, -10, 20, 8, 36, 0) // simple sail
    g.generateTexture('boat', 48, 24)
    g.destroy()
  }

  makeBubbleTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false })
    g.fillStyle(0x4cc9f0, 1)
    g.fillCircle(8, 8, 8)
    g.lineStyle(2, 0xffffff, 0.6)
    g.strokeCircle(8, 8, 8)
    g.generateTexture('bubble', 16, 16)
    g.destroy()
  }

  makeFishTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false })
    g.fillStyle(0xffb703, 1)
    g.fillEllipse(16, 12, 28, 18)
    g.fillTriangle(2, 12, 10, 6, 10, 18) // tail
    g.generateTexture('fish', 32, 24)
    g.destroy()
  }
}