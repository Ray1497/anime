(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const W = window.AnimeFilm.WORLD;
  const TE = window.AnimeFilm.TRAIN_EVENTS;
  const MathU = window.AnimeFilm.Math;

  // 9 Directed Cinema Shots spanning exactly 75.0 seconds
  const SHOTS = [
    {
      name: "establishing_crane",
      start: 0.0, end: 9.0,
      posA: [34.0, 15.5, 22.0], posB: [16.0, 6.2, 13.0],
      lookA: [-6.0, 1.8, -10.0], lookB: [-4.0, 1.8, -10.5],
      fovA: 42, fovB: 40,
      shake: 0.015,
    },
    {
      name: "seawall_tetrapods_glide",
      start: 9.0, end: 17.0,
      posA: [28.0, -0.35, 18.0], posB: [-8.0, 1.6, 11.0],
      lookA: [-18.0, 0.2, -10.0], lookB: [-14.0, 1.0, -11.5],
      fovA: 46, fovB: 44,
      shake: 0.02,
    },
    {
      name: "girl_waiting_alert",
      start: 17.0, end: 25.0,
      posA: [1.85, 1.85, -3.2], posB: [0.85, 1.65, -4.6],
      lookA: [-1.6, 1.45, -10.8], lookB: [-1.6, 1.55, -11.2],
      fovA: 40, fovB: 38,
      shake: 0.018,
    },
    {
      name: "hero_train_pass",
      start: 25.0, end: 34.0,
      posA: [10.5, 1.25, -6.2], posB: [7.2, 1.05, -7.2],
      lookA: [-1.5, 2.0, -12.5], lookB: [-1.2, 2.1, -12.5],
      fovA: 48, fovB: 52,
      shake: 0.055,
    },
    {
      name: "rear_departure_magic_hour",
      start: 34.0, end: 42.0,
      posA: [-10.0, 4.2, -5.2], posB: [-4.0, 5.8, -1.8],
      lookA: [42.0, 2.2, -12.5], lookB: [58.0, 3.0, -12.5],
      fovA: 44, fovB: 42,
      shake: 0.015,
    },
    {
      name: "torii_blue_hour_overlook",
      start: 42.0, end: 51.0,
      posA: [23.1, 11.4, -32.8], posB: [21.4, 11.1, -30.5],
      lookA: [-1.5, 0.5, -2.0], lookB: [-2.5, 0.2, 0.0],
      fovA: 46, fovB: 42,
      shake: 0.012,
    },
    {
      name: "starry_night_lighthouse",
      start: 51.0, end: 60.0,
      posA: [18.0, 7.5, -4.0], posB: [8.0, 5.8, 4.0],
      lookA: [-34.0, 8.5, 48.0], lookB: [-42.0, 10.5, 62.0],
      fovA: 52, fovB: 50,
      shake: 0.012,
    },
    {
      name: "midnight_last_train_telephoto",
      start: 60.0, end: 68.0,
      posA: [2.5, 3.6, 46.0], posB: [-2.5, 3.0, 42.0],
      lookA: [0.0, 1.8, -12.5], lookB: [0.0, 1.8, -12.5],
      fovA: 28, fovB: 28,
      shake: 0.010,
    },
    {
      name: "dawn_break_loop",
      start: 68.0, end: 75.0,
      posA: [24.0, 9.2, 22.0], posB: [34.0, 15.5, 22.0],
      lookA: [-6.0, 1.8, -10.0], lookB: [-6.0, 1.8, -10.0],
      fovA: 42, fovB: 42,
      shake: 0.012,
    },
  ];

  function evalCrossingPass(t, ev) {
    let alert = 0;
    let gateClosed = 0;
    let trainVisible = false;
    let trainX = 240;

    if (t >= ev.alertStart && t <= ev.gateUpEnd + 0.5) {
      if (t < ev.gateUpStart) {
        alert = MathU.smoothstep(ev.alertStart, ev.alertStart + 0.25, t);
      } else {
        alert = 1.0 - MathU.smoothstep(ev.gateUpStart, ev.gateUpStart + 1.2, t);
      }

      if (t < ev.gateDownStart) {
        gateClosed = 0;
      } else if (t <= ev.gateDownEnd) {
        const u = (t - ev.gateDownStart) / (ev.gateDownEnd - ev.gateDownStart);
        gateClosed = MathU.easeOutBack(u, 0.85);
      } else if (t < ev.gateUpStart) {
        gateClosed = 1.0;
      } else {
        const u = (t - ev.gateUpStart) / (ev.gateUpEnd - ev.gateUpStart);
        gateClosed = 1.0 - MathU.smootherstep(0, 1, u);
      }
    }

    const x = (t - ev.centerTime) * ev.speed * ev.dir;
    if (Math.abs(x) < 175) {
      trainVisible = true;
      trainX = x;
    }

    return { alert, gateClosed: MathU.clamp(gateClosed, 0, 1.06), visible: trainVisible, x: trainX, dir: ev.dir };
  }

  function evaluateTimeline(t) {
    const wrapped = ((t % W.LOOP_DURATION) + W.LOOP_DURATION) % W.LOOP_DURATION;

    const p1 = evalCrossingPass(wrapped, TE.pass1);
    const p2 = evalCrossingPass(wrapped, TE.pass2);

    const crossingState = {
      alert: Math.max(p1.alert, p2.alert),
      gateClosed: Math.max(p1.gateClosed, p2.gateClosed),
    };
    const trainState = p1.visible
      ? { visible: true, x: p1.x, dir: p1.dir }
      : p2.visible
      ? { visible: true, x: p2.x, dir: p2.dir }
      : { visible: false, x: 240, dir: 1 };

    let activeShot = SHOTS[0];
    for (let i = 0; i < SHOTS.length; i++) {
      if (wrapped >= SHOTS[i].start && wrapped < SHOTS[i].end) {
        activeShot = SHOTS[i];
        break;
      }
    }

    const u = MathU.smootherstep(activeShot.start, activeShot.end, wrapped);
    const pos = new THREE.Vector3(
      MathU.lerp(activeShot.posA[0], activeShot.posB[0], u),
      MathU.lerp(activeShot.posA[1], activeShot.posB[1], u),
      MathU.lerp(activeShot.posA[2], activeShot.posB[2], u)
    );
    const look = new THREE.Vector3(
      MathU.lerp(activeShot.lookA[0], activeShot.lookB[0], u),
      MathU.lerp(activeShot.lookA[1], activeShot.lookB[1], u),
      MathU.lerp(activeShot.lookA[2], activeShot.lookB[2], u)
    );
    const fov = MathU.lerp(activeShot.fovA, activeShot.fovB, u);

    // Handheld micro-breathing & intensified trackside shake as hero train sweeps past
    const trainRumble =
      activeShot.name === "hero_train_pass" && trainState.visible
        ? Math.exp(-Math.pow(trainState.x / 14.0, 2)) * 0.14
        : 0.0;
    const shakeAmp = activeShot.shake + trainRumble;
    pos.x += (Math.sin(wrapped * 2.1) * 0.6 + Math.sin(wrapped * 19.3) * trainRumble * 3.0) * shakeAmp;
    pos.y += (Math.cos(wrapped * 1.65) * 0.5 + Math.cos(wrapped * 23.7) * trainRumble * 2.5) * shakeAmp;

    // Gentle shot-boundary fade breaths & seamless loop dissolve
    let curtainAlpha = 0.0;
    if (wrapped < 1.3) {
      curtainAlpha = 1.0 - MathU.smoothstep(0.0, 1.3, wrapped);
    } else if (wrapped > 73.5) {
      curtainAlpha = MathU.smoothstep(73.5, 75.0, wrapped);
    } else {
      // Micro 0.18s film cut dip only on major Act transitions
      const actCuts = [17.0, 42.0, 68.0];
      for (let i = 0; i < actCuts.length; i++) {
        const d = Math.abs(wrapped - actCuts[i]);
        if (d < 0.28) {
          curtainAlpha = Math.max(curtainAlpha, (1.0 - d / 0.28) * 0.42);
        }
      }
    }

    // Opening title fade (1.6s -> 7.6s) and Ending kanji fade (69.0s -> 74.2s)
    const titleAlpha = MathU.smoothstep(1.5, 2.8, wrapped) * (1.0 - MathU.smoothstep(6.2, 7.6, wrapped));
    const endingAlpha = MathU.smoothstep(68.8, 70.2, wrapped) * (1.0 - MathU.smoothstep(73.2, 74.6, wrapped));

    return {
      t: wrapped,
      cameraPos: pos,
      cameraLook: look,
      fov,
      crossingState,
      trainState,
      curtainAlpha,
      titleAlpha,
      endingAlpha,
    };
  }

  window.AnimeFilm.Director = { evaluateTimeline, SHOTS };
})();