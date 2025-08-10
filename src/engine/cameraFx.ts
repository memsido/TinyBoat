import Phaser from 'phaser'

export class CameraFx {
  cam: Phaser.Cameras.Scene2D.Camera
  time: Phaser.Time.Clock
  constructor(scene: Phaser.Scene) {
    this.cam = scene.cameras.main
    this.time = scene.time
  }
  shake(intensity = 0.002, ms = 120) {
    this.cam.shake(ms, intensity)
  }
  hitStop(ms = 80) {
    const t = this.time
    const orig = t.timeScale
    t.timeScale = 0.0001
    t.delayedCall(ms, () => (t.timeScale = orig))
  }
}