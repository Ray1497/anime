(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const Shaders = window.AnimeFilm.Shaders;

  function createPostRenderer(canvas) {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
    renderer.outputEncoding = THREE.LinearEncoding;
    renderer.toneMapping = THREE.NoToneMapping;

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const rtType = isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;

    function makeRT(w, h, type) {
      return new THREE.WebGLRenderTarget(Math.max(w, 2), Math.max(h, 2), {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: type || rtType,
        depthBuffer: true,
        stencilBuffer: false,
      });
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let sceneRT = makeRT(width, height, rtType);
    let brightRT = makeRT(Math.floor(width / 2), Math.floor(height / 2), rtType);
    let blurA = makeRT(Math.floor(width / 4), Math.floor(height / 4), rtType);
    let blurB = makeRT(Math.floor(width / 4), Math.floor(height / 4), rtType);
    let streakA = makeRT(Math.floor(width / 4), Math.floor(height / 8), rtType);
    let streakB = makeRT(Math.floor(width / 4), Math.floor(height / 8), rtType);

    // Fallback gracefully to UnsignedByteType if HalfFloat render target is incomplete on GPU
    const gl = renderer.getContext();
    renderer.setRenderTarget(sceneRT);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      sceneRT.dispose(); brightRT.dispose(); blurA.dispose(); blurB.dispose(); streakA.dispose(); streakB.dispose();
      sceneRT = makeRT(width, height, THREE.UnsignedByteType);
      brightRT = makeRT(Math.floor(width / 2), Math.floor(height / 2), THREE.UnsignedByteType);
      blurA = makeRT(Math.floor(width / 4), Math.floor(height / 4), THREE.UnsignedByteType);
      blurB = makeRT(Math.floor(width / 4), Math.floor(height / 4), THREE.UnsignedByteType);
      streakA = makeRT(Math.floor(width / 4), Math.floor(height / 8), THREE.UnsignedByteType);
      streakB = makeRT(Math.floor(width / 4), Math.floor(height / 8), THREE.UnsignedByteType);
    }
    renderer.setRenderTarget(null);

    const postScene = new THREE.Scene();
    const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(quadGeo);
    postScene.add(quad);

    const brightMat = Shaders.createBrightPassMaterial();
    const blurMat = Shaders.createBlurMaterial();
    const compMat = Shaders.createCompositeMaterial();

    function resize(w, h) {
      width = Math.max(w, 2);
      height = Math.max(h, 2);
      const pr = Math.min(window.devicePixelRatio || 1, 2.0);
      renderer.setPixelRatio(pr);
      renderer.setSize(width, height, false);
      const pw = Math.max(Math.floor(width * pr), 2);
      const ph = Math.max(Math.floor(height * pr), 2);

      sceneRT.setSize(pw, ph);
      brightRT.setSize(Math.max(Math.floor(pw / 2), 2), Math.max(Math.floor(ph / 2), 2));
      blurA.setSize(Math.max(Math.floor(pw / 4), 2), Math.max(Math.floor(ph / 4), 2));
      blurB.setSize(Math.max(Math.floor(pw / 4), 2), Math.max(Math.floor(ph / 4), 2));
      streakA.setSize(Math.max(Math.floor(pw / 4), 2), Math.max(Math.floor(ph / 8), 2));
      streakB.setSize(Math.max(Math.floor(pw / 4), 2), Math.max(Math.floor(ph / 8), 2));
    }

    function renderPass(mat, target) {
      quad.material = mat;
      renderer.setRenderTarget(target);
      renderer.render(postScene, postCam);
    }

    function render(scene, camera, atmo) {
      // 1. Main 3D scene pass
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);

      // 2. Highlight bright-pass extraction
      brightMat.uniforms.tDiffuse.value = sceneRT.texture;
      renderPass(brightMat, brightRT);

      // 3. Soft separable Gaussian bloom (2 iterations)
      blurMat.uniforms.uResolution.value.set(blurA.width, blurA.height);
      blurMat.uniforms.uRadius.value = 1.6;
      blurMat.uniforms.tDiffuse.value = brightRT.texture;
      blurMat.uniforms.uDirection.value.set(1, 0);
      renderPass(blurMat, blurA);

      blurMat.uniforms.tDiffuse.value = blurA.texture;
      blurMat.uniforms.uDirection.value.set(0, 1);
      renderPass(blurMat, blurB);

      blurMat.uniforms.uRadius.value = 2.4;
      blurMat.uniforms.tDiffuse.value = blurB.texture;
      blurMat.uniforms.uDirection.value.set(1, 0);
      renderPass(blurMat, blurA);

      blurMat.uniforms.tDiffuse.value = blurA.texture;
      blurMat.uniforms.uDirection.value.set(0, 1);
      renderPass(blurMat, blurB);

      // 4. Anamorphic horizontal lens flare streaks (signature Shinkai glow)
      blurMat.uniforms.uResolution.value.set(streakA.width, streakA.height);
      blurMat.uniforms.uRadius.value = 3.8;
      blurMat.uniforms.tDiffuse.value = brightRT.texture;
      blurMat.uniforms.uDirection.value.set(1, 0);
      renderPass(blurMat, streakA);

      blurMat.uniforms.uRadius.value = 6.2;
      blurMat.uniforms.tDiffuse.value = streakA.texture;
      blurMat.uniforms.uDirection.value.set(1, 0);
      renderPass(blurMat, streakB);

      // 5. Final cinema composite to screen
      compMat.uniforms.tScene.value = sceneRT.texture;
      compMat.uniforms.tBloom.value = blurB.texture;
      compMat.uniforms.tStreak.value = streakB.texture;
      compMat.uniforms.uTime.value = atmo.t;
      compMat.uniforms.uExposure.value = atmo.exposure * 0.94;
      compMat.uniforms.uBloomStrength.value = atmo.bloomStrength * 0.58;
      compMat.uniforms.uStreakStrength.value = 0.16 + atmo.lampGlow * 0.24;
      compMat.uniforms.uGradeWarm.value = atmo.gradeWarm;
      compMat.uniforms.uGradeCool.value = atmo.gradeCool;

      renderPass(compMat, null);
    }

    resize(width, height);
    return { renderer, resize, render };
  }

  window.AnimeFilm.Engine = window.AnimeFilm.Engine || {};
  window.AnimeFilm.Engine.createPostRenderer = createPostRenderer;
})();