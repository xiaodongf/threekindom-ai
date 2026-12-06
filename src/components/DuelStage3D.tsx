import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { getHeroDuelProfile } from '../game/heroDuelProfiles.js';
import type { General, Language, TerrainType } from '../game/types.js';
import { battleAudio } from '../utils/battleAudio.js';
import { createFlashLimiter, shakeScale } from '../utils/comfort.js';
import { createFrameGovernor, getQuality, useQualityTier } from '../utils/quality.js';
import { buildDuelArena3D, getArenaLook } from './duel/duelArena3D.js';
import {
  FINALE_DURATION,
  INTRO_DURATION,
  buildExchangePlan,
  sampleExchangeFrame,
  sampleFinaleFrame,
  sampleIdleFrame,
  sampleIntroFrame,
} from './duel/duelChoreography.js';
import { DisposeBag } from './duel/duelGeometry3D.js';
import type { MountedGeneralRig3D } from './duel/duelModels3D.js';
import { applyRigPose3D, buildMountedGeneralRig3D, flashRig } from './duel/duelModels3D.js';
import type {
  DuelCalloutBanner,
  DuelCutInState,
  DuelExchangeEvent,
  DuelStagePhase,
  ExchangePlan,
  SampledDuelFrame,
} from './duel/duelTypes.js';
import { createDuelPostFx, createDuelVfx } from './duel/duelVfx3D.js';
import { createContactShadow } from './gfx/contactShadow.js';
import { createHeightFog, readBackdropStrip } from './gfx/heightFog.js';
import { createSceneEnvironment } from './gfx/sceneEnvironment.js';
import { applyToneMapping, toneExposure } from './gfx/toneMapping.js';
import { Art } from './ui/Art.js';
import { bestArt } from '../utils/art.js';
import { useVisualTheme } from '../utils/artLook.js';
import { prefersReducedMotion } from '../utils/motion.js';
import { hasPaintedRider, makePaintedDuel } from './riverInk/paintedDuel.js';

/** Strength of the lens-side key light that follows each general (candela) */
const HERO_KEY_INTENSITY = 24;
/**
 * Most device pixels the stage renders per frame. The stage grows with the window, and on a
 * high-density screen its full pixel ratio would double the GPU's work; past this budget it
 * renders a little under the screen's density instead (about what the old, smaller stage cost).
 */
const STAGE_PIXEL_BUDGET = 3.0e6;
/** The pixel ratio to render a w by h stage at: the device's, capped by quality and the budget */
const stagePixelRatio = (dpr: number, w: number, h: number): number =>
  Math.max(1, Math.min(dpr, Math.sqrt(STAGE_PIXEL_BUDGET / Math.max(1, w * h))));

interface DuelStage3DProps {
  attacker: General;
  defender: General;
  terrain: TerrainType;
  isNight?: boolean;
  cityId?: string;
  lang: Language;
  atkHp: number;
  defHp: number;
  speed: 1 | 2;
  activeExchange: DuelExchangeEvent | null;
  finaleWinner: 'attacker' | 'defender' | 'draw' | null;
  /** Optional demo scrub time (seconds) for deterministic visual inspection */
  demoTimeSec?: number;
  onIntroComplete?: () => void;
  onApplyHp?: (atkHp: number, defHp: number) => void;
  onExchangeComplete?: (event: DuelExchangeEvent) => void;
  onCutInChange?: (cutIn: DuelCutInState | null) => void;
  onCallout?: (callout: DuelCalloutBanner) => void;
}

interface StageState {
  phase: DuelStagePhase;
  phaseTime: number;
  hitStopLeft: number;
  cameraShake: number;
  punch: number;
  flash: number;
  activeEvent: DuelExchangeEvent | null;
  plan: ExchangePlan | null;
  firedKeys: Set<string>;
  hpApplied: boolean;
  cutInActive: boolean;
  finaleWinner: 'attacker' | 'defender' | 'draw' | null;
  finaleTriggeredAudio: boolean;
  orbitYawOffset: number;
  orbitPitchOffset: number;
  dragging: boolean;
  lastPointerX: number;
  lastPointerY: number;
  disarmSpawned: boolean;
  /** Visual QA only: hold the choreography clock still while poses settle */
  debugFrozen: boolean;
  /** Visual QA only: [posX, posY, posZ, lookX, lookY, lookZ, fov] overriding the cinematic camera */
  debugCam: number[] | null;
  debugFrameMs: number;
  /** Visual QA only: milliseconds from building the scene to its first frame */
  debugStartMs: number;
}

export function DuelStage3D({
  attacker,
  defender,
  terrain,
  isNight = false,
  cityId,
  lang,
  atkHp,
  defHp,
  speed,
  activeExchange,
  finaleWinner,
  demoTimeSec,
  onIntroComplete,
  onApplyHp,
  onExchangeComplete,
  onCutInChange,
  onCallout,
}: DuelStage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const visualTheme = useVisualTheme();
  const calm = prefersReducedMotion();
  const paintedCanvas = useRef<HTMLCanvasElement>(null);
  const painted = visualTheme === 'river-ink';
  const useCels = painted && (webglFailed || calm || (hasPaintedRider(attacker) && hasPaintedRider(defender)));
  const [letterboxAmount, setLetterboxAmount] = useState(0);
  const [chronoTint, setChronoTint] = useState(0);

  // Live refs so the render loop never has to rebuild the WebGL scene when props change
  const speedRef = useRef<1 | 2>(speed);
  speedRef.current = speed;

  const hpRef = useRef({ atk: atkHp, def: defHp });
  hpRef.current = { atk: atkHp, def: defHp };

  const callbacksRef = useRef({ onIntroComplete, onApplyHp, onExchangeComplete, onCutInChange, onCallout });
  callbacksRef.current = { onIntroComplete, onApplyHp, onExchangeComplete, onCutInChange, onCallout };

  const stateRef = useRef<StageState>({
    phase: 'intro',
    phaseTime: 0,
    hitStopLeft: 0,
    cameraShake: 0,
    punch: 0,
    flash: 0,
    activeEvent: null,
    plan: null,
    firedKeys: new Set(),
    hpApplied: false,
    cutInActive: false,
    finaleWinner: null,
    finaleTriggeredAudio: false,
    orbitYawOffset: 0,
    orbitPitchOffset: 0,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    disarmSpawned: false,
    debugFrozen: false,
    debugCam: null,
    debugFrameMs: 0,
    debugStartMs: 0,
  });

  const qualityTier = useQualityTier();
  const atkProfile = useMemo(() => getHeroDuelProfile(attacker), [attacker]);
  const defProfile = useMemo(() => getHeroDuelProfile(defender), [defender]);

  // Feed an incoming exchange into the animation state machine
  useEffect(() => {
    const st = stateRef.current;
    if (activeExchange && st.activeEvent?.id !== activeExchange.id) {
      st.activeEvent = activeExchange;
      st.plan = buildExchangePlan(activeExchange, atkProfile, defProfile);
      st.phase = 'exchange';
      st.phaseTime = typeof demoTimeSec === 'number' && demoTimeSec > 0 ? demoTimeSec : 0;
      st.firedKeys.clear();
      st.hpApplied = false;
      st.cutInActive = false;
      st.hitStopLeft = 0;
      st.orbitYawOffset = 0;
      st.orbitPitchOffset = 0;
    }
  }, [activeExchange, atkProfile, defProfile, demoTimeSec]);

  // Enter the finale directly (demo, or when the duel is skipped)
  useEffect(() => {
    const st = stateRef.current;
    if (finaleWinner && st.phase !== 'exchange' && st.phase !== 'finale') {
      st.finaleWinner = finaleWinner;
      st.phase = 'finale';
      st.phaseTime = typeof demoTimeSec === 'number' && demoTimeSec > 0 ? demoTimeSec : 0;
      st.finaleTriggeredAudio = false;
      st.disarmSpawned = false;
    }
  }, [finaleWinner, demoTimeSec]);

  // The same clock owns the round callbacks in the painted stage, WebGL stage and
  // software fallback. Switching renderers preserves the phase and the fired cue set.
  const sampleClock = useCallback((clockDt: number, simDt: number, totalElapsed: number) => {
    const st = stateRef.current;

    let poseDt = simDt;
    let sampled: SampledDuelFrame;
    let completed: DuelExchangeEvent | null = null;
    if (st.phase === 'intro') {
      st.phaseTime += clockDt;
      sampled = sampleIntroFrame(st.phaseTime, atkProfile, defProfile);
      if (st.phaseTime >= INTRO_DURATION) {
        st.phase = st.finaleWinner ? 'finale' : 'idle';
        st.phaseTime = 0;
        callbacksRef.current.onIntroComplete?.();
      }
    } else if (st.phase === 'exchange' && st.plan && st.activeEvent) {
      const plan = st.plan;
      const ev = st.activeEvent;
      const scale = sampleExchangeFrame(st.phaseTime, plan, hpRef.current.atk, hpRef.current.def, atkProfile, defProfile).timeScale;
      st.phaseTime += clockDt * scale;
      poseDt = simDt * scale;
      sampled = sampleExchangeFrame(st.phaseTime, plan, hpRef.current.atk, hpRef.current.def, atkProfile, defProfile);

      if (plan.cutIn) {
        const shouldShow = st.phaseTime >= plan.cutIn.start && st.phaseTime <= plan.cutIn.end;
        if (shouldShow && !st.cutInActive) {
          st.cutInActive = true;
          battleAudio.playBulletTimeWhoosh(0.22);
          const hero = plan.cutIn.side === 'left' ? attacker : defender;
          const prof = plan.cutIn.side === 'left' ? atkProfile : defProfile;
          const chrono = plan.cutIn.kind === 'chrono';
          callbacksRef.current.onCutInChange?.({
            side: plan.cutIn.side,
            heroName: hero.name,
            skillName: chrono ? { en: 'Chrono-Insight Counter', zh: '穿越者先知破招' } : hero.signatureSkill.name,
            battleCry: chrono
              ? { en: 'Your historical flaw is laid bare — strike now!', zh: '史书破绽已尽收眼底——破招！' }
              : hero.signatureSkill.battleCry,
            portrait: hero.portrait,
            accentColor: chrono ? '#38bdf8' : prof.auraColor,
            kind: plan.cutIn.kind,
          });
        } else if (!shouldShow && st.cutInActive) {
          st.cutInActive = false;
          callbacksRef.current.onCutInChange?.(null);
        }
      }

      for (const cue of plan.swingCues) {
        if (st.phaseTime >= cue.time && !st.firedKeys.has(cue.key)) {
          st.firedKeys.add(cue.key);
          battleAudio.playWeaponSwing(cue.weight, 0.16);
        }
      }

      if (!st.hpApplied && st.phaseTime >= plan.hpApplyTime) {
        st.hpApplied = true;
        callbacksRef.current.onApplyHp?.(ev.atkHpAfter, ev.defHpAfter);
      }

      if (st.phaseTime >= plan.duration) {
        if (st.cutInActive) {
          st.cutInActive = false;
          callbacksRef.current.onCutInChange?.(null);
        }
        completed = ev;
      }
    } else if (st.phase === 'finale' && st.finaleWinner) {
      const scale = sampleFinaleFrame(st.phaseTime, st.finaleWinner, atkProfile, defProfile).timeScale;
      st.phaseTime = Math.min(FINALE_DURATION, st.phaseTime + clockDt * scale);
      poseDt = simDt * scale;
      sampled = sampleFinaleFrame(st.phaseTime, st.finaleWinner, atkProfile, defProfile);
      if (!st.finaleTriggeredAudio) {
        st.finaleTriggeredAudio = true;
        battleAudio.playArmyCheer(st.finaleWinner === 'attacker', 0.2);
      }
    } else {
      sampled = sampleIdleFrame(totalElapsed, hpRef.current.atk, hpRef.current.def, atkProfile, defProfile);
    }

    return {sampled, completed, poseDt};
  }, [attacker, defender, atkProfile, defProfile]);

  const finishClockExchange = useCallback((completed: DuelExchangeEvent | null) => {
    if (completed) {
      const st = stateRef.current;
      st.activeEvent = null;
      st.plan = null;
      if (completed.isFinalRound && completed.winnerIfFinal) {
        st.finaleWinner = completed.winnerIfFinal;
        st.phase = 'finale';
        st.finaleTriggeredAudio = false;
        st.disarmSpawned = false;
      } else {
        st.phase = 'idle';
      }
      st.phaseTime = 0;
      callbacksRef.current.onExchangeComplete?.(completed);
    }

  }, []);

  useEffect(() => {
    if (!useCels && !webglFailed) return;
    const canvas = paintedCanvas.current;
    const render = canvas ? makePaintedDuel(canvas,attacker,defender,terrain,isNight,calm,cityId) : null;
    let raf=0;
    let last=performance.now();
    let time=0;
    let lastImpact=-10;
    let nextPaint=0;
    const tick=(now:number)=>{
      const dt=Math.min(.08,Math.max(0,(now-last)/1000))*speedRef.current;
      last=now;
      time+=dt;
      const {sampled,completed}=sampleClock(dt,dt,time);
      const st=stateRef.current;
      if(st.phase==='exchange' && st.plan){
        for(const burst of st.plan.bursts){
          if(st.phaseTime<burst.time || st.firedKeys.has(burst.key)) continue;
          st.firedKeys.add(burst.key);
          if(burst.kind!=='whiff'){
            if(burst.kind==='heavy'||burst.kind==='skill') battleAudio.playHeavyImpact(.21);
            else battleAudio.playBladeParry(1,.18);
            lastImpact=time;
          }
          if(burst.callout) callbacksRef.current.onCallout?.(burst.callout);
        }
      }
      if(now>=nextPaint){
        render?.(sampled,time,time-lastImpact);
        nextPaint=now+(calm?90:1000/30);
      }
      finishClockExchange(completed);
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf);
  },[useCels,webglFailed,sampleClock,finishClockExchange,attacker,defender,terrain,isNight,calm,cityId]);

  useEffect(() => {
    const container = containerRef.current;
    if (useCels || webglFailed || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
    } catch {
      setWebglFailed(true);
      return;
    }

    const bag = new DisposeBag();
    const quality = getQuality();
    let dpr = Math.min(quality.pixelRatioCap, window.devicePixelRatio || 1);
    const width = container.clientWidth || 840;
    const height = container.clientHeight || 400;
    renderer.setPixelRatio(stagePixelRatio(dpr, width, height));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    applyToneMapping(renderer);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    // The painted still shows through until the first real frame is on screen
    renderer.domElement.style.opacity = '0';
    renderer.domElement.style.transition = 'opacity 450ms ease-out';
    let revealed = false;

    const scene = new THREE.Scene();
    const arena = buildDuelArena3D(attacker, defender, terrain, isNight, bag, quality.crowd);
    const look = arena.look;
    scene.add(arena.group);
    scene.fog = new THREE.FogExp2(look.fog, look.fogDensity);
    scene.background = new THREE.Color(look.skyStops[0]);
    renderer.toneMappingExposure = toneExposure(look.exposure);

    // Image-based lighting from the battlefield's own sky, so armour and steel reflect the scene
    const sunDir = new THREE.Vector3(...look.sunPos).normalize();
    const environment = createSceneEnvironment(renderer, {
      skyStops: [look.skyStops[0], look.skyStops[2], look.fog, look.groundInner, '#0c0a08'],
      sunDir,
      sunColor: look.sunColor,
    });
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.8;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.2, 200);
    camera.position.set(0, 3, 10.6);

    // Light rig: low sun behind the generals for a hard rim, soft sky bounce, and a fill from the lens side
    scene.add(new THREE.HemisphereLight(look.hemiSky, look.hemiGround, look.hemiIntensity));

    const sun = new THREE.DirectionalLight(look.sunColor, look.sunIntensity);
    sun.position.copy(sunDir).multiplyScalar(30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(quality.shadowMapLive, quality.shadowMapLive);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -13;
    sun.shadow.camera.right = 13;
    sun.shadow.camera.top = 11;
    sun.shadow.camera.bottom = -11;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(look.fillColor, look.fillIntensity);
    fill.position.set(3.5, 6, 12);
    scene.add(fill);

    const clashLight = new THREE.PointLight('#ffdf88', 0, 18, 1.6);
    scene.add(clashLight);
    // A soft key that rides with the lens during signature-skill close-ups
    const heroLight = new THREE.PointLight('#fff1dc', 0, 14, 1.4);
    scene.add(heroLight);
    let heroLightLevel = 0;
    let clashLightIntensity = 0;

    // The two generals. The right-hand one is mirrored so both weapon arms face the lens.
    const leftRig = buildMountedGeneralRig3D(attacker, atkProfile, bag);
    const rightRig = buildMountedGeneralRig3D(defender, defProfile, bag);
    rightRig.root.scale.z = -1;
    scene.add(leftRig.root, rightRig.root);

    // A patch of shade directly under each horse: the low sun throws its shadow far behind,
    // and without this the hooves do not seem to touch the ground
    const contactShadows = [leftRig, rightRig].map((rig) => {
      const shade = createContactShadow(3.3, 1.5, 0.5);
      scene.add(shade.mesh);
      return { rig, shade };
    });

    // A warm key on each general from the lens side. The low sun sits behind them, and without
    // this their faces and the fronts of their armour are lost in their own shade.
    const heroKeys = [leftRig, rightRig].map((rig) => {
      const key = new THREE.SpotLight('#ffe6c4', HERO_KEY_INTENSITY, 15, 0.3, 0.85, 1.4);
      scene.add(key, key.target);
      return { rig, key };
    });

    const vfx = createDuelVfx(scene, bag, look.dust, look.ember);
    const leftRibbon = vfx.createRibbon();
    const rightRibbon = vfx.createRibbon();
    // The lens holds the two generals and softens the ring behind them; ink rims the figures
    const post = createDuelPostFx(renderer, scene, camera, width, height, {
      samples: quality.msaaSamples,
      bloomScale: quality.bloomScale,
      depthFx: {
        dof: true,
        rays: true,
        ink: true,
        lens: quality.lens,
        aperture: 1.5,
        maxBlur: 10,
        focusRange: 0.12,
        inkStrength: 0.7,
        raysStrength: 3.4,
        // The painted backdrop stands 46 from the ring's centre; nothing in the ring is this far
        skyFrom: 34,
      },
    });
    // The painted sky's own sun, not the light rig's, is where the shafts come from
    post.depthFx?.findSunOnScreen(true);
    const grade = post.grade.uniforms;

    // Fog that lies on the ground and takes its far colour from the painted horizon, so the
    // field fades into the painting instead of ending at a line in front of it
    const heightFog = createHeightFog({
      falloff: 0.55,
      density: 0.006 + look.mist * 0.034,
      sunDir,
      sunColor: new THREE.Color(look.fog).lerp(new THREE.Color(look.sunColor), 0.5),
      sunAmount: 0.3 + look.mist * 0.25,
    });
    let backdropStrip: THREE.DataTexture | null = null;
    let stripTries = 0;

    // Chrono-Insight: the predicted arc of the enemy's blow, dynamically tracking live weapon tip -> chest
    const chronoArcMat = bag.add(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.5, 1.6, 2.4),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const chronoArcGeo = bag.add(new THREE.PlaneGeometry(1, 0.065, 20, 1));
    const chronoArc = new THREE.Mesh(chronoArcGeo, chronoArcMat);
    chronoArc.frustumCulled = false;
    const chronoRingMat = chronoArcMat.clone();
    bag.add(chronoRingMat);
    const chronoRing = new THREE.Mesh(bag.add(new THREE.RingGeometry(0.38, 0.47, 32)), chronoRingMat);
    chronoRing.position.set(-1.1, 2.7, 0.4);
    scene.add(chronoArc, chronoRing);

    // Flying 3D projectiles for bow generals (arrows/chakrams) and feather-fan strategists (wind-fire waves)
    const makeArrowProj = (colorHex: string) => {
      const grp = new THREE.Group();
      const shaft = new THREE.Mesh(
        bag.add(new THREE.CylinderGeometry(0.016, 0.016, 1.05, 6)),
        bag.add(new THREE.MeshStandardMaterial({ color: '#6b492a', roughness: 0.7 }))
      );
      shaft.rotation.z = Math.PI * 0.5;
      const head = new THREE.Mesh(
        bag.add(new THREE.ConeGeometry(0.048, 0.2, 6)),
        bag.add(new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex).multiplyScalar(2.2) }))
      );
      head.rotation.z = -Math.PI * 0.5;
      head.position.x = 0.58;
      const fletch = new THREE.Mesh(
        bag.add(new THREE.ConeGeometry(0.055, 0.18, 4)),
        bag.add(new THREE.MeshBasicMaterial({ color: '#f8fafc' }))
      );
      fletch.rotation.z = Math.PI * 0.5;
      fletch.position.x = -0.46;
      grp.add(shaft, head, fletch);
      grp.visible = false;
      scene.add(grp);
      return grp;
    };
    const makeFanWaveProj = (colorHex: string) => {
      const grp = new THREE.Group();
      const wave = new THREE.Mesh(
        bag.add(new THREE.TorusGeometry(0.58, 0.055, 8, 24, Math.PI * 0.88)),
        bag.add(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(colorHex).multiplyScalar(2.1),
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      wave.rotation.z = -Math.PI * 0.44;
      grp.add(wave);
      grp.visible = false;
      scene.add(grp);
      return grp;
    };
    const leftBowProj = atkProfile.weaponClass === 'bow' ? makeArrowProj(atkProfile.auraColor) : null;
    const rightBowProj = defProfile.weaponClass === 'bow' ? makeArrowProj(defProfile.auraColor) : null;
    const leftFanProj = atkProfile.weaponClass === 'fan' ? makeFanWaveProj(atkProfile.auraColor) : null;
    const rightFanProj = defProfile.weaponClass === 'fan' ? makeFanWaveProj(defProfile.auraColor) : null;

    // The loser's own weapon, knocked spinning out of their hand
    let disarmed: THREE.Object3D | null = null;
    const disarmedVel = new THREE.Vector3();
    let disarmedRestY = 1.4;

    const va = new THREE.Vector3();
    const vb = new THREE.Vector3();
    const vc = new THREE.Vector3();
    const bladeCentre = (rig: MountedGeneralRig3D, out: THREE.Vector3) => {
      rig.trailBase.getWorldPosition(va);
      rig.trailTip.getWorldPosition(vb);
      return out.lerpVectors(va, vb, 0.55);
    };

    // Drag to orbit while idle
    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.dragging = true;
      stateRef.current.lastPointerX = e.clientX;
      stateRef.current.lastPointerY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      const st = stateRef.current;
      if (!st.dragging) return;
      const dx = e.clientX - st.lastPointerX;
      const dy = e.clientY - st.lastPointerY;
      st.lastPointerX = e.clientX;
      st.lastPointerY = e.clientY;
      st.orbitYawOffset = Math.max(-1.1, Math.min(1.1, st.orbitYawOffset - dx * 0.006));
      st.orbitPitchOffset = Math.max(-1.4, Math.min(2.4, st.orbitPitchOffset + dy * 0.012));
    };
    const onPointerUp = () => {
      stateRef.current.dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 840;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const ratio = stagePixelRatio(dpr, w, h);
      if (ratio !== renderer.getPixelRatio()) {
        renderer.setPixelRatio(ratio);
        post.setPixelRatio(ratio);
      }
      renderer.setSize(w, h);
      post.setSize(w, h);
    });
    ro.observe(container);

    const isDemo = window.location.search.includes('demoDuel');
    if (isDemo) {
      (window as unknown as { __duelStage?: unknown }).__duelStage = stateRef.current;
    }

    battleAudio.playWarDrum(0.24);
    heightFog.apply(scene);

    // If this machine cannot hold the frame rate, drop to one device pixel per pixel, once
    const governor = createFrameGovernor(() => {
      if (renderer.getPixelRatio() <= 1) return;
      dpr = 1;
      renderer.setPixelRatio(1);
      post.setPixelRatio(1);
    });

    const mayFlash = createFlashLimiter();
    let rafId = 0;
    let cancelled = false;
    let lastTime = performance.now();
    let totalElapsed = 0;
    let hoofSoundCooldown = 0;
    let lastUiLetterbox = -1;
    let lastUiChrono = -1;
    let lastCutId = -1;
    let camReady = false;
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    let camFov = 34;
    const impactScreen = new THREE.Vector2(0.5, 0.5);
    const tint = new THREE.Vector3(1, 1, 1);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const frameStart = performance.now();
      governor(now - lastTime);
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const st = stateRef.current;

      // The painted horizon loads on its own time; once it is in, hand its colours to the fog
      if (!backdropStrip && stripTries < 600) {
        stripTries += 1;
        backdropStrip = readBackdropStrip(arena.backdrop.texture, arena.backdrop.horizonV, arena.backdrop.tint);
        if (backdropStrip) {
          heightFog.setBackdropStrip({ texture: backdropStrip, repeat: 1 / arena.backdrop.arc, amount: 0.9, near: 14, far: 40 });
        }
      }

      // Hit-stop: the fighters freeze on the blow while sparks and camera keep moving
      let simDt = rawDt * speedRef.current;
      if (st.hitStopLeft > 0) {
        st.hitStopLeft = Math.max(0, st.hitStopLeft - rawDt);
        simDt = 0.0004;
      }
      const clockDt = st.debugFrozen ? 0 : simDt;
      let poseDt = simDt;
      totalElapsed += simDt;
      hoofSoundCooldown = Math.max(0, hoofSoundCooldown - rawDt);

      const {sampled, completed, poseDt: sampleDt} = sampleClock(clockDt, simDt, totalElapsed);
      poseDt = st.debugFrozen ? rawDt : sampleDt;

      // -------------------------------------------------- pose both generals
      const hooves = [
        ...applyRigPose3D(leftRig, sampled.left, poseDt, totalElapsed),
        ...applyRigPose3D(rightRig, sampled.right, poseDt, totalElapsed + 3.7),
      ];
      for (const h of hooves) vfx.spawnDust(h.x, h.y, h.z, 1, false);
      if (hooves.length > 0 && hoofSoundCooldown <= 0) {
        battleAudio.playHoofGallop(0.11);
        hoofSoundCooldown = 0.2;
      }
      leftRig.root.updateMatrixWorld(true);
      rightRig.root.updateMatrixWorld(true);
      for (const { rig, key } of heroKeys) {
        const p = rig.root.position;
        key.position.set(p.x * 0.3, 5.4, p.z + 7.6);
        key.target.position.set(p.x, 2.3, p.z);
        key.target.updateMatrixWorld();
      }

      // -------------------------------------------------- blows landing this frame
      if (st.phase === 'exchange' && st.plan) {
        for (const b of st.plan.bursts) {
          if (st.phaseTime < b.time || st.firedKeys.has(b.key)) continue;
          st.firedKeys.add(b.key);

          const striker = b.striker === 'right' ? rightRig : leftRig;
          const victim = b.striker === 'right' ? leftRig : rightRig;
          const point = new THREE.Vector3();
          if (b.striker === 'both' || b.kind === 'parry') {
            point.addVectors(bladeCentre(leftRig, vc), bladeCentre(rightRig, new THREE.Vector3())).multiplyScalar(0.5);
          } else if (b.kind === 'whiff') {
            bladeCentre(striker, point);
          } else {
            victim.chest.getWorldPosition(point);
            point.lerp(bladeCentre(striker, vc), 0.3);
          }

          if (b.kind === 'whiff') {
            vfx.spawnDust(point.x, 0.3, point.z, 5, false);
          } else {
            const color =
              b.kind === 'chrono'
                ? '#38bdf8'
                : b.kind === 'skill'
                  ? striker.profile.auraColor
                  : '#ffcf5a';
            const heavy = b.kind !== 'parry';
            vfx.spawnSparks(point, b.kind === 'skill' ? 110 : heavy ? 80 : 46, color, heavy ? 1.15 : 0.85);
            vfx.flare(point, color, b.kind === 'skill' ? 3.3 : heavy ? 2.7 : 1.9);
            vfx.spawnDust(point.x, 0.12, point.z, heavy ? 10 : 4, heavy);
            if (heavy) {
              vfx.shock(point.x, point.z, color, b.kind === 'skill' ? 13 : 9);
              if (b.striker !== 'both') flashRig(victim, 1);
              else {
                flashRig(leftRig, 0.5);
                flashRig(rightRig, 0.5);
              }
              // Never more than three full-frame flashes a second, and none if flashes are off
              if (mayFlash(now)) st.flash = Math.max(st.flash, b.kind === 'skill' ? 0.16 : 0.07);
            }

            clashLight.position.copy(point).add(va.set(0, 0.2, 0.8));
            clashLight.color.set(color);
            clashLightIntensity = b.kind === 'skill' ? 34 : heavy ? 24 : 15;

            st.hitStopLeft = b.hitStopSec;
            st.cameraShake = Math.max(st.cameraShake, b.shake);
            st.punch = Math.max(st.punch, heavy ? 1 : 0.5);
            vc.copy(point).project(camera);
            impactScreen.set(vc.x * 0.5 + 0.5, vc.y * 0.5 + 0.5);

            if (b.kind === 'skill') {
              battleAudio.playSkillSurge(0.24);
              battleAudio.playHeavyImpact(0.24);
            } else if (b.kind === 'chrono') {
              battleAudio.playSkillSurge(0.22);
              battleAudio.playBladeParry(1.3, 0.2);
            } else if (b.kind === 'heavy') {
              battleAudio.playHeavyImpact(0.24);
            } else {
              battleAudio.playBladeParry(1.05, 0.18);
            }
          }
          if (b.callout) callbacksRef.current.onCallout?.(b.callout);
        }
      }

      if (st.phase === 'finale' && st.finaleWinner && st.finaleWinner !== 'draw') {
        const loser = st.finaleWinner === 'attacker' ? rightRig : leftRig;
        if (!st.disarmSpawned && st.phaseTime > 0.18) {
          st.disarmSpawned = true;
          if (disarmed) scene.remove(disarmed);
          loser.weapon.visible = true;
          loser.weapon.updateWorldMatrix(true, false);
          disarmed = loser.weapon.clone();
          loser.weapon.visible = false;
          loser.weapon.matrixWorld.decompose(disarmed.position, disarmed.quaternion, disarmed.scale);
          scene.add(disarmed);
          const away = st.finaleWinner === 'attacker' ? 1 : -1;
          disarmedVel.set(away * 1.6, 5.2, 2.2);
          disarmedRestY = loser.style === 'short' ? 1.5 : 2.3;
          vfx.spawnSparks(disarmed.position, 30, '#ffcf5a', 0.8);
          vfx.spawnDust(loser.root.position.x, 0.15, 0, 8, true);
        }
      }

      finishClockExchange(completed);

      // -------------------------------------------------- effects
      vfx.updateRibbon(leftRibbon, leftRig.trailBase, leftRig.trailTip, sampled.left.trailIntensity, sampled.left.trailColor, poseDt);
      vfx.updateRibbon(rightRibbon, rightRig.trailBase, rightRig.trailTip, sampled.right.trailIntensity, sampled.right.trailColor, poseDt);
      vfx.update(rawDt, totalElapsed);

      chronoArcMat.opacity = sampled.chronoScanAlpha * 0.9;
      chronoRingMat.opacity = sampled.chronoScanAlpha;
      if (sampled.chronoScanAlpha > 0.01) {
        rightRig.trailTip.getWorldPosition(va);
        leftRig.chest.getWorldPosition(vb);
        const pos = chronoArcGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i <= 20; i++) {
          const u = i / 20;
          const ax = va.x + (vb.x - va.x) * u;
          const ay = va.y + (vb.y - va.y) * u + Math.sin(u * Math.PI) * 0.55;
          const az = va.z + (vb.z - va.z) * u + Math.sin(u * Math.PI) * 0.25;
          pos.setXYZ(i, ax, ay + 0.032, az);
          pos.setXYZ(i + 21, ax, ay - 0.032, az);
        }
        pos.needsUpdate = true;
        chronoRing.position.copy(vb);
        chronoRing.lookAt(camera.position);
        chronoRing.scale.setScalar(0.85 + Math.sin(totalElapsed * 12) * 0.18);
      }

      // Update flying 3D arrows / strategist wind-fire waves during active bow & fan strikes
      const updateRangedProj = (
        proj: THREE.Group | null,
        striker: MountedGeneralRig3D,
        victim: MountedGeneralRig3D,
        strikes: number[] | undefined,
        isFan: boolean
      ) => {
        if (!proj) return;
        if (st.phase !== 'exchange' || !strikes || strikes.length === 0) {
          proj.visible = false;
          return;
        }
        let activeU = -1;
        for (const tc of strikes) {
          const u = (st.phaseTime - (tc - 0.24)) / 0.24;
          if (u >= 0 && u <= 1) {
            activeU = u;
            break;
          }
        }
        if (activeU < 0) {
          proj.visible = false;
          return;
        }
        proj.visible = true;
        striker.trailTip.getWorldPosition(va);
        victim.chest.getWorldPosition(vb);
        proj.position.lerpVectors(va, vb, activeU);
        proj.position.y += Math.sin(activeU * Math.PI) * (isFan ? 0.15 : 0.35);
        vc.subVectors(vb, va).normalize();
        proj.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), vc);
        if (isFan) {
          proj.scale.setScalar(0.65 + activeU * 0.85);
        }
      };
      updateRangedProj(leftBowProj, leftRig, rightRig, st.plan?.script.left.strikes, false);
      updateRangedProj(rightBowProj, rightRig, leftRig, st.plan?.script.right.strikes, false);
      updateRangedProj(leftFanProj, leftRig, rightRig, st.plan?.script.left.strikes, true);
      updateRangedProj(rightFanProj, rightRig, leftRig, st.plan?.script.right.strikes, true);

      if (disarmed) {
        if (disarmed.position.y > disarmedRestY || disarmedVel.y > 0) {
          disarmedVel.y -= 13.5 * rawDt;
          disarmed.position.addScaledVector(disarmedVel, rawDt);
          disarmed.rotation.z += rawDt * 11;
          disarmed.rotation.x += rawDt * 3;
          if (disarmed.position.y <= disarmedRestY && disarmedVel.y <= 0) {
            // It comes down point-first and stands quivering in the earth
            disarmed.position.y = disarmedRestY;
            disarmed.rotation.set(0.12, 0.4, Math.PI - 0.22);
            vfx.spawnDust(disarmed.position.x, 0.1, disarmed.position.z, 6, false);
          }
        }
      }

      if (clashLightIntensity > 0.4) {
        clashLightIntensity *= Math.pow(0.004, rawDt);
        clashLight.intensity = clashLightIntensity;
      } else {
        clashLight.intensity = 0;
      }

      // Banners, cheering ranks, torch flicker: the wind freshens when the armies roar
      arena.wind.update(totalElapsed, 1 + sampled.bannerCheer * 0.9);
      arena.camp.update(totalElapsed);
      const cheer = sampled.bannerCheer > 0.15 ? sampled.bannerCheer : 0;
      for (const figures of [...arena.crowds.left, ...arena.crowds.right]) {
        figures.uniforms.uFigTime.value = totalElapsed;
        figures.uniforms.uFigCheer.value += (cheer - figures.uniforms.uFigCheer.value) * Math.min(1, rawDt * 6);
      }
      // The flames draw their own licking shape; the light and the flame's height rise and fall together
      arena.fire?.update(totalElapsed);
      arena.brazierLights.forEach((l, idx) => {
        const flicker = Math.sin(totalElapsed * 12 + idx * 2.1) * 0.6 + Math.sin(totalElapsed * 31 + idx) * 0.4;
        l.intensity = 26 + flicker * 7;
        arena.brazierFlames[idx]?.scale.set(1, 1 + flicker * 0.06, 1);
      });
      for (const c of contactShadows) {
        c.rig.root.getWorldPosition(vc);
        c.shade.mesh.position.set(vc.x, 0.02, vc.z);
        c.shade.mesh.rotation.y = c.rig.root.rotation.y;
      }

      // -------------------------------------------------- camera rig
      let tx = sampled.camera.posX;
      let ty = sampled.camera.posY;
      let tz = sampled.camera.posZ;
      if (st.phase === 'idle' && (Math.abs(st.orbitYawOffset) > 0.001 || Math.abs(st.orbitPitchOffset) > 0.001)) {
        const r = Math.hypot(tx, tz);
        const yaw = Math.atan2(tx, tz) + st.orbitYawOffset;
        tx = Math.sin(yaw) * r;
        tz = Math.cos(yaw) * r;
        ty = Math.max(1.2, ty + st.orbitPitchOffset);
      }
      va.set(tx, ty, tz);
      vb.set(sampled.camera.lookX, sampled.camera.lookY, sampled.camera.lookZ);
      let targetFov = sampled.camera.fov;
      if (st.debugCam) {
        va.set(st.debugCam[0], st.debugCam[1], st.debugCam[2]);
        vb.set(st.debugCam[3], st.debugCam[4], st.debugCam[5]);
        targetFov = st.debugCam[6] ?? targetFov;
        camReady = false;
      }
      if (!camReady || sampled.camera.cutId !== lastCutId) {
        camReady = true;
        camPos.copy(va);
        camLook.copy(vb);
        camFov = targetFov;
      } else {
        const kCam = 1 - Math.exp(-8 * rawDt);
        camPos.lerp(va, kCam);
        camLook.lerp(vb, kCam);
        camFov += (targetFov - camFov) * kCam;
      }
      lastCutId = sampled.camera.cutId;

      st.cameraShake = Math.max(0, st.cameraShake - rawDt * 2.4);
      st.punch = Math.max(0, st.punch - rawDt * 4.5);
      st.flash = Math.max(0, st.flash - rawDt * 3.2);
      const trauma = st.cameraShake * st.cameraShake * shakeScale();
      const e = now * 0.001;
      const shakeX = (Math.sin(e * 47.1) + Math.sin(e * 83.7 + 1.3)) * 0.5 * trauma * 0.3;
      const shakeY = (Math.sin(e * 53.9 + 2.1) + Math.sin(e * 71.3)) * 0.5 * trauma * 0.24;

      heroLightLevel += ((sampled.camera.cutId === 1 ? 1 : 0) - heroLightLevel) * (1 - Math.exp(-10 * rawDt));
      heroLight.intensity = heroLightLevel * 15;
      heroLight.position.copy(camPos).add(vc.set(0, 0.9, 0.4));

      // Punch-in: a short dolly toward the point of impact
      vc.subVectors(camLook, camPos).normalize();
      camera.position.copy(camPos).addScaledVector(vc, st.punch * 0.55);
      camera.position.x += shakeX;
      camera.position.y += shakeY;
      const fov = camFov - st.punch * 2.4;
      if (Math.abs(camera.fov - fov) > 0.02) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(camLook);
      camera.rotateZ(Math.sin(e * 61.7) * trauma * 0.03);

      // -------------------------------------------------- grade
      grade.uBlur.value = sampled.radialBlur + st.punch * 0.032;
      (grade.uCenter.value as THREE.Vector2).lerp(st.punch > 0.05 ? impactScreen : va2.set(0.5, 0.5), 0.3);
      grade.uAberration.value = trauma * 0.012 + st.punch * 0.004;
      grade.uFlash.value = st.flash;
      grade.uVignette.value = 0.5 + sampled.letterbox * 0.18;
      const ch = sampled.chronoScanAlpha;
      tint.set(1 - ch * 0.3, 1 - ch * 0.05, 1 + ch * 0.25);
      (grade.uTint.value as THREE.Vector3).copy(tint);
      grade.uSaturation.value = 1.08 - ch * 0.4;

      const roundedLb = Math.round(sampled.letterbox * 20) / 20;
      if (roundedLb !== lastUiLetterbox) {
        lastUiLetterbox = roundedLb;
        setLetterboxAmount(roundedLb);
      }
      const roundedCh = Math.round(sampled.chronoScanAlpha * 20) / 20;
      if (roundedCh !== lastUiChrono) {
        lastUiChrono = roundedCh;
        setChronoTint(roundedCh);
      }

      if (post.depthFx) {
        post.depthFx.setFocus(camera.position.distanceTo(camLook));
        post.depthFx.setSun(sunDir);
      }
      post.render();
      if (!revealed) {
        revealed = true;
        renderer.domElement.style.opacity = '1';
      }
      st.debugFrameMs = st.debugFrameMs * 0.9 + (performance.now() - frameStart) * 0.1;
    };
    const va2 = new THREE.Vector2();

    // Compile the scene's shaders off the main thread before the first frame, so the duel
    // opens on its painted still and then plays without a stall
    const builtAt = performance.now();
    const start = () => {
      if (cancelled) return;
      stateRef.current.debugStartMs = performance.now() - builtAt;
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    };
    renderer.compileAsync(scene, camera).then(start, start);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (isDemo) delete (window as unknown as { __duelStage?: unknown }).__duelStage;
      post.dispose();
      environment.dispose();
      backdropStrip?.dispose();
      contactShadows.forEach((c) => c.shade.dispose());
      bag.dispose();
      renderer.dispose();
    };
  }, [attacker, defender, terrain, isNight, atkProfile, defProfile, qualityTier, visualTheme, useCels, webglFailed, sampleClock, finishClockExchange]);

  const stillUrl = getArenaLook(terrain, isNight).panoUrl;

  if (useCels) {
    return <canvas ref={paintedCanvas} width={1008} height={480} data-painted-duel
      role="img" aria-label={lang==='zh' ? `${attacker.name.zh}与${defender.name.zh}阵前单挑` : `${attacker.name.en} and ${defender.name.en} in a mounted duel`}
      className="block w-full aspect-[21/10] rounded-xl border border-stone-400/50" />;
  }
  if (webglFailed) {
    return (
      <div data-duel-fallback className="relative w-full aspect-[21/10] rounded-xl overflow-hidden bg-slate-950 border border-amber-500/30 flex items-center justify-center">
        <Art
          src={stillUrl}
          alt="Duel Arena"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 text-center space-y-1 px-4">
          <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
            {lang === 'zh' ? '3D 演武场（WebGL 降级模式）' : '3D Duel Arena (Fallback Mode)'}
          </div>
          <div className="text-[11px] text-slate-300">
            {lang === 'zh'
              ? '浏览器未开启 WebGL 加速，仍可完整进行三回合单挑对决。'
              : 'WebGL unavailable in this browser — full 3-round duel mechanics remain active.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full aspect-[21/10] rounded-xl overflow-hidden bg-[#0b0e14] bg-cover bg-center border border-[#d4a853]/35 shadow-inner select-none cursor-grab active:cursor-grabbing"
      style={{ backgroundImage: `linear-gradient(rgba(8,10,16,0.45), rgba(8,10,16,0.45)), url(${bestArt(stillUrl)})` }}
    >
      <div
        ref={containerRef}
        className="w-full h-full"
      />

      {/* Chrono-Insight scan frame */}
      {chronoTint > 0.05 && (
        <div
          className="pointer-events-none absolute inset-0 border-2 border-cyan-400/70"
          style={{
            opacity: chronoTint * 0.75,
            background: 'radial-gradient(circle at center, transparent 42%, rgba(74,140,122,0.34) 100%)',
          }}
        />
      )}

      {/* Letterbox bars during the intro, signature skills and the finish */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 bg-black transition-all duration-300"
        style={{ height: `${Math.round(letterboxAmount * 9)}%` }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-black transition-all duration-300"
        style={{ height: `${Math.round(letterboxAmount * 9)}%` }}
      />

      <div className="pointer-events-none absolute bottom-2 right-2.5 z-10 px-2 py-0.5 rounded-full bg-black/55 border border-white/10 text-[10px] text-slate-300/85 backdrop-blur-sm">
        {lang === 'zh' ? '3D 实景 · 拖拽可环视武将' : 'Real-Time 3D · Drag to Orbit'}
      </div>
    </div>
  );
}
