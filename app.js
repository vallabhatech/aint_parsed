/* parsed: a no-dependency, gesture-first audio experience. */
(() => {
  'use strict';

  const stage = document.querySelector('#fullscreenStage');
  const appShell = document.querySelector('#appShell');
  const exitButton = document.querySelector('#exitButton');
  const stageArt = document.querySelector('#stageArt');
  const stageKicker = document.querySelector('#stageKicker');
  const stageTitle = document.querySelector('#stageTitle');
  const stageDescription = document.querySelector('#stageDescription');
  const stageStatus = document.querySelector('#stageStatus');
  const equalizer = document.querySelector('#equalizer');
  const tracks = {
    drift: { number: '01', title: 'Slow tide', description: 'Warm water, softer thoughts.', label: 'SLOW TIDE', sound: 'drift' },
    afterglow: { number: '02', title: 'Afterglow', description: 'The day can end gently.', label: 'LAST LIGHT', sound: 'afterglow' },
    rain: { number: '03', title: 'Window seat', description: 'Let the rain hold the room.', label: 'WINDOW SEAT', sound: 'rain' },
    orbit: { number: '04', title: 'Far from here', description: 'Nothing to solve out there.', label: 'FAR FROM HERE', sound: 'orbit' }
  };
  const audioElements = Object.fromEntries(Object.keys(tracks).map((key) => [key, document.querySelector(`#audio-${key}`)]));

  let audioContext = null;
  let masterGain = null;
  const sourceNodes = new Map();
  let activeTrack = null;
  let fullscreenMode = 'closed'; // closed | css | native
  let lastLaunchButton = null;
  let stopWhenVisible = false;

  /* Locally synthesize short, loopable WAV textures so no remote audio host is needed. */
  function makeAmbientWave(kind) {
    const sampleRate = 22050;
    const seconds = 8;
    const sampleCount = sampleRate * seconds;
    const samples = new Float32Array(sampleCount);
    let noiseState = kind.length * 8731 + 12345;
    let filteredNoise = 0;
    const random = () => {
      noiseState = (noiseState * 1664525 + 1013904223) >>> 0;
      return (noiseState / 4294967296) * 2 - 1;
    };
    const presets = {
      // Keep the fundamental chords in the speaker-friendly midrange for phones.
      drift: { notes: [220, 277.18, 329.63, 415.3], noise: 0.035, filter: 0.18, pulse: 0.08 },
      afterglow: { notes: [196, 246.94, 293.66, 392], noise: 0.018, filter: 0.16, pulse: 0.06 },
      rain: { notes: [261.63, 329.63, 392, 523.25], noise: 0.14, filter: 0.24, pulse: 0.18 },
      orbit: { notes: [174.61, 220, 261.63, 349.23], noise: 0.024, filter: 0.18, pulse: 0.04 }
    }[kind];

    for (let i = 0; i < sampleCount; i += 1) {
      const t = i / sampleRate;
      const slow = 0.68 + 0.22 * Math.sin((Math.PI * 2 * t) / seconds);
      let tone = 0;
      presets.notes.forEach((hz, index) => {
        const detune = index * 0.17;
        const fundamental = Math.sin(2 * Math.PI * (hz + detune) * t);
        const overtone = Math.sin(2 * Math.PI * (hz * 2 + detune) * t) * 0.18;
        tone += (fundamental + overtone) / (index + 1.5);
      });
      const rawNoise = random();
      filteredNoise += presets.filter * (rawNoise - filteredNoise);
      const breath = 1 + presets.pulse * Math.sin((Math.PI * 2 * t) / 5.3);
      const rainTap = kind === 'rain' && random() > 0.998 ? (random() * 2 - 1) * 0.25 : 0;
      samples[i] = (tone * 0.105 + filteredNoise * presets.noise + rainTap) * slow * breath;
    }

    let peak = 0;
    for (let i = 0; i < sampleCount; i += 1) peak = Math.max(peak, Math.abs(samples[i]));
    // Normalize each generated loop close to full digital level; the media and master gain stay at 1.0.
    const scale = peak ? 0.95 / peak : 1;
    const buffer = new ArrayBuffer(44 + sampleCount * 2);
    const view = new DataView(buffer);
    const writeText = (offset, value) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
    writeText(0, 'RIFF'); view.setUint32(4, 36 + sampleCount * 2, true); writeText(8, 'WAVE');
    writeText(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); writeText(36, 'data'); view.setUint32(40, sampleCount * 2, true);
    for (let i = 0; i < sampleCount; i += 1) {
      const phase = i / sampleCount;
      const edge = Math.min(1, phase * 35, (1 - phase) * 35);
      view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * scale * edge)) * 32767, true);
    }
    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  }

  Object.keys(audioElements).forEach((key) => {
    const audio = audioElements[key];
    audio.src = makeAmbientWave(key);
    audio.volume = 1;
    audio.muted = false;
  });

  function getAudioContext() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw new Error('This browser does not support Web Audio.');
    if (!audioContext) {
      audioContext = new Context();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 1;
      masterGain.connect(audioContext.destination);
    }
    return audioContext;
  }

  function stopActiveAudio({ suspend = false } = {}) {
    Object.values(audioElements).forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (error) {
        console.warn('Audio could not be reset cleanly.', error);
      }
    });
    activeTrack = null;
    equalizer.classList.add('audio-paused');
    if (suspend && audioContext && audioContext.state === 'running') {
      audioContext.suspend().catch((error) => console.warn('Audio context could not be suspended.', error));
    }
  }

  function activateCssFullscreen(targetElement) {
    targetElement.hidden = false;
    targetElement.classList.add('stage-css-active');
    document.body.classList.add('stage-open');
    appShell.setAttribute('aria-hidden', 'true');
    targetElement.setAttribute('aria-hidden', 'false');
    fullscreenMode = 'css';
    window.requestAnimationFrame(() => exitButton.focus({ preventScroll: true }));
  }

  function removeCssFullscreen() {
    stage.classList.remove('stage-css-active');
    document.body.classList.remove('stage-open');
    appShell.removeAttribute('aria-hidden');
    stage.setAttribute('aria-hidden', 'true');
    stage.hidden = true;
    fullscreenMode = 'closed';
  }

  /* Call from a direct tap/click; native API requests are made before this function yields. */
  function enterCrossPlatformFullscreen(targetElement, optionalVideoElement) {
    const nativeRequest = targetElement.requestFullscreen
      ? (options) => targetElement.requestFullscreen(options)
      : targetElement.webkitRequestFullscreen
        ? () => targetElement.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT)
        : targetElement.msRequestFullscreen
          ? () => targetElement.msRequestFullscreen()
          : null;

    if (nativeRequest) {
      let requestResult;
      try {
        requestResult = targetElement.requestFullscreen
          ? nativeRequest({ navigationUI: 'hide' })
          : nativeRequest();
      } catch (firstError) {
        try {
          requestResult = targetElement.requestFullscreen ? nativeRequest() : nativeRequest();
        } catch (secondError) {
          activateCssFullscreen(targetElement);
          stageStatus.textContent = 'Using the in-page fullscreen view for this browser.';
          return Promise.resolve(false);
        }
      }

      // Put the stage on screen immediately; native success will replace this fallback.
      activateCssFullscreen(targetElement);
      stageStatus.textContent = '';
      const entered = Promise.resolve(requestResult).then(() => {
        if (document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement) {
          stage.classList.remove('stage-css-active');
          document.body.classList.remove('stage-open');
          appShell.setAttribute('aria-hidden', 'true');
          stage.setAttribute('aria-hidden', 'false');
          fullscreenMode = 'native';
          return true;
        }
        // Older prefixed APIs may resolve without exposing a fullscreenElement.
        if (requestResult === undefined && targetElement.webkitRequestFullscreen) {
          stage.classList.remove('stage-css-active');
          document.body.classList.remove('stage-open');
          appShell.setAttribute('aria-hidden', 'true');
          fullscreenMode = 'native';
          return true;
        }
        return false;
      }).catch((error) => {
        console.info('Native fullscreen was unavailable; keeping the CSS stage.', error);
        activateCssFullscreen(targetElement);
        stageStatus.textContent = 'Using the in-page fullscreen view for this browser.';
        return false;
      });

      if (optionalVideoElement && typeof optionalVideoElement.webkitEnterFullscreen === 'function') {
        try { optionalVideoElement.webkitEnterFullscreen(); } catch (error) { console.info('iOS video fullscreen was unavailable.', error); }
      }
      return entered;
    }

    // iOS Safari does not offer element fullscreen for a non-video stage.
    activateCssFullscreen(targetElement);
    stageStatus.textContent = 'Using the in-page fullscreen view for this browser.';
    if (optionalVideoElement && typeof optionalVideoElement.webkitEnterFullscreen === 'function') {
      try { optionalVideoElement.webkitEnterFullscreen(); } catch (error) { console.info('iOS video fullscreen was unavailable.', error); }
    }
    return Promise.resolve(false);
  }

  async function startAudio(key) {
    const audio = audioElements[key];
    try {
      const context = getAudioContext();
      if (!sourceNodes.has(key)) {
        const source = context.createMediaElementSource(audio);
        source.connect(masterGain);
        sourceNodes.set(key, source);
      }
      audio.volume = 1;
      audio.muted = false;
      masterGain.gain.value = 1;
      audio.currentTime = 0;

      // Both calls happen inside the original click task to preserve the browser gesture grant.
      const resumePromise = context.state === 'suspended' ? context.resume() : Promise.resolve();
      const playPromise = audio.play();
      await Promise.all([resumePromise, playPromise]);
      activeTrack = key;
      equalizer.classList.remove('audio-paused');
      stageStatus.textContent = '';
    } catch (error) {
      stopActiveAudio();
      console.error('Playback could not start.', error);
      stageStatus.textContent = 'Playback was blocked. Tap Launch once more to allow audio.';
      throw error;
    }
  }

  function renderTrack(key) {
    const track = tracks[key];
    stage.className = `stage stage-${key}`;
    stage.setAttribute('aria-label', `${track.title} listening experience`);
    stageKicker.textContent = `${track.number} — ${track.label}`;
    stageTitle.textContent = track.title;
    stageDescription.textContent = track.description;
    stageArt.setAttribute('aria-label', `${track.title} animated atmosphere`);
    stageStatus.textContent = '';
  }

  function launchExperience(key, button) {
    if (!tracks[key]) return;
    const switching = fullscreenMode !== 'closed';
    if (activeTrack && activeTrack !== key) stopActiveAudio();
    lastLaunchButton = button;
    renderTrack(key);

    // Start fullscreen and audio before returning from the trusted click handler.
    const fullscreenPromise = switching
      ? Promise.resolve(false)
      : enterCrossPlatformFullscreen(stage, null);
    const playbackPromise = startAudio(key);
    Promise.allSettled([fullscreenPromise, playbackPromise]).then((results) => {
      const playback = results[1];
      if (playback.status === 'rejected') {
        stageStatus.textContent = 'Playback was blocked. Tap Launch once more to allow audio.';
      }
    });
  }

  function exitExperience({ stopAudio = true, restoreFocus = true } = {}) {
    const nativeFullscreen = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
    const wasCssFullscreen = fullscreenMode === 'css' && !nativeFullscreen;
    if (stopAudio) stopActiveAudio();
    if (nativeFullscreen) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (exit) {
        try {
          const result = exit.call(document);
          if (result && typeof result.catch === 'function') result.catch((error) => console.info('Native fullscreen exit was unavailable.', error));
        } catch (error) {
          console.info('Native fullscreen exit was unavailable.', error);
        }
      }
    }
    if (wasCssFullscreen) {
      stage.classList.remove('stage-css-active');
      stage.classList.add('stage-exit');
      window.setTimeout(() => {
        removeCssFullscreen();
        stage.classList.remove('stage-exit');
        if (restoreFocus && lastLaunchButton) lastLaunchButton.focus({ preventScroll: true });
      }, 220);
    } else {
      removeCssFullscreen();
      if (restoreFocus && lastLaunchButton) window.requestAnimationFrame(() => lastLaunchButton.focus({ preventScroll: true }));
    }
  }

  document.querySelectorAll('[data-launch]').forEach((button) => {
    button.addEventListener('click', (event) => {
      launchExperience(event.currentTarget.dataset.launch, event.currentTarget);
    });
  });

  exitButton.addEventListener('click', () => exitExperience());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && fullscreenMode !== 'closed') {
      event.preventDefault();
      exitExperience();
    }
  }, true);

  function syncFullscreenState() {
    const nativeFullscreen = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
    if (nativeFullscreen) {
      // Fullscreen changes never pause audio. They only switch stage presentation.
      stage.hidden = false;
      stage.setAttribute('aria-hidden', 'false');
      appShell.setAttribute('aria-hidden', 'true');
      stage.classList.remove('stage-css-active');
      document.body.classList.remove('stage-open');
      fullscreenMode = 'native';
    } else if (fullscreenMode === 'native') {
      // Escape/system exit from native fullscreen dismisses the overlay and keeps audio policy independent.
      removeCssFullscreen();
      if (lastLaunchButton) window.requestAnimationFrame(() => lastLaunchButton.focus({ preventScroll: true }));
    }
  }
  document.addEventListener('fullscreenchange', syncFullscreenState);
  document.addEventListener('webkitfullscreenchange', syncFullscreenState);
  document.addEventListener('MSFullscreenChange', syncFullscreenState);

  function stopForBackground() {
    stopActiveAudio({ suspend: true });
    stopWhenVisible = true;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopForBackground();
    else if (stopWhenVisible && audioContext && audioContext.state === 'running') {
      audioContext.suspend().catch((error) => console.warn('Audio context could not be suspended.', error));
      stopWhenVisible = false; // Playback resumes only after another explicit Launch tap.
    }
  });
  window.addEventListener('pagehide', stopForBackground);

  // Keep the helper available for debugging and embedding without adding a framework dependency.
  window.enterCrossPlatformFullscreen = enterCrossPlatformFullscreen;
})();
