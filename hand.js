// MediaPipe Tasks Vision 0.10.21 and the original float16 model are served from this site.
const vision = new URL("./vendor", import.meta.url).href;
const model = vision + "/hand_landmarker.task";
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const hypot2d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fingers = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

function isTwoHandHeart(h1, h2) {
  const palm2d = Math.max(0.06, 0.5 * (hypot2d(h1[0], h1[9]) + hypot2d(h2[0], h2[9])));
  const thumbClose = hypot2d(h1[4], h2[4]) < palm2d * 1.45;
  const upperClose = Math.min(hypot2d(h1[8], h2[8]), hypot2d(h1[12], h2[12])) < palm2d * 1.55;
  const upperAboveThumb = 0.5 * (h1[8].y + h2[8].y) < 0.5 * (h1[4].y + h2[4].y) - palm2d * 0.15;
  const wristsApart = Math.abs(h1[0].x - h2[0].x) > palm2d * 0.32;
  return thumbClose && upperClose && upperAboveThumb && wristsApart;
}

export function createHands(video, { onHand, onLost, onStatus }) {
  let current = null;
  const pocketCamera = matchMedia("(pointer: coarse)").matches;
  const frameInterval = pocketCamera ? 83 : 55;

  function stop(message = "off") {
    const session = current;
    current = null;
    if (session) {
      cancelAnimationFrame(session.frame);
      clearTimeout(session.timeout);
      session.stream?.getTracks().forEach(track => track.stop());
      video.pause();
      video.srcObject = null;
      try { session.detector?.close(); } catch { /* The detector may already have stopped. */ }
    }
    onLost();
    onStatus(message);
  }

  function input(session, landmarks, world, now) {
    const points = world || landmarks;
    const palm = Math.max(.001, gap(points[5], points[17]));
    const ratio = gap(points[4], points[8]) / palm;
    const wristSize = Math.max(.001, gap(points[0], points[9]));
    const extension = fingers.map(([mcp, pip, dip, tip]) => {
      const arc = gap(points[mcp], points[pip]) + gap(points[pip], points[dip]) + gap(points[dip], points[tip]);
      return gap(points[mcp], points[tip]) > arc * .835 && gap(points[0], points[tip]) > wristSize * 1.45;
    });
    const [extIndex, extMiddle, extRing, extPinky] = extension;
    const count = extension.filter(Boolean).length;
    if (ratio > .49) session.armed = true;
    const reaching = gap(points[5], points[8]) > palm * .61 || count >= 2;
    const pinching = session.armed && (reaching || session.pinching) && ratio < (session.pinching ? .47 : .33);
    if (pinching !== session.pinching) {
      session.pinchFrames++;
      if (session.pinchFrames >= 2) {
        session.pinching = pinching;
        session.pinchFrames = 0;
        session.change = pinching ? "grab" : "release";
        session.pose = "neutral";
        session.since = now + 125;
      }
    } else session.pinchFrames = 0;

    const isPeace = !session.pinching && ratio > 0.46 && extIndex && extMiddle && !extRing && !extPinky && gap(points[8], points[12]) > palm * 0.20;
    const isPoint = !session.pinching && ratio > 0.48 && extIndex && !extMiddle && !extRing && !extPinky;
    const isFist = !session.pinching && (count === 0 || (count === 1 && !extIndex));
    const pose = session.pinching || (reaching && ratio < .34)
      ? "neutral"
      : isPeace
        ? "peace"
        : isPoint
          ? "point"
          : count >= 3
            ? "open"
            : isFist
              ? "fist"
              : "neutral";

    if (pose !== session.candidate) {
      session.candidate = pose;
      session.since = now;
    }
    let action = session.change;
    session.change = null;
    const holdMs = pose === "peace" ? 220 : 150;
    if (now - session.since > holdMs && pose !== session.pose) {
      session.pose = pose;
      if (pose !== "neutral") action = pose;
    }
    const [thumb, tip] = [landmarks[4], landmarks[8]];
    onHand({
      x: (.89 - .5 * (thumb.x + tip.x)) / .78,
      y: (.5 * (thumb.y + tip.y) - .12) / .77,
      pinching: session.pinching,
      action,
      pose: session.pose,
      heartProgress: 0,
      now
    });
  }

  function track(session, now) {
    if (current !== session) return;
    if (video.readyState >= 2 && video.videoWidth > 0 &&
        video.currentTime !== session.videoTime && now - session.lastFrame >= frameInterval) {
      session.lastFrame = now;
      session.videoTime = video.currentTime;
      let detected;
      try {
        detected = session.detector.detectForVideo(video, now);
      } catch (error) {
        session.detectionErrors += 1;
        if (session.detectionErrors >= 3) {
          console.warn("Hand tracking could not process a camera frame.", error);
          stop("processing");
          return;
        }
        session.frame = requestAnimationFrame(time => track(session, time));
        return;
      }
      session.detectionErrors = 0;
      if (!session.hasFrames) {
        session.hasFrames = true;
        clearTimeout(session.timeout);
        onStatus("ready");
      }
      const allHands = detected.landmarks || [];
      if (allHands.length >= 2 && isTwoHandHeart(allHands[0], allHands[1])) {
        session.lastHand = now;
        session.lost = false;
        if (!session.heartSince) session.heartSince = now;
        const cx = 0.5 * (allHands[0][8].x + allHands[1][8].x);
        const cy = 0.5 * (allHands[0][8].y + allHands[1][8].y);
        const heartProgress = Math.min(1, Math.max(0, (now - session.heartSince) / 620));
        const fireHeart = heartProgress >= 1 && (now - session.lastHeartFire > 2200);
        if (fireHeart) {
          session.lastHeartFire = now;
          session.heartSince = now + 900;
        }
        onHand({
          x: (0.89 - cx) / 0.78,
          y: (cy - 0.12) / 0.77,
          pinching: false,
          action: fireHeart ? "heart" : null,
          pose: "heart",
          heartProgress,
          now
        });
      } else {
        session.heartSince = 0;
        const hand = allHands[0];
        if (hand) {
          session.lastHand = now;
          session.lost = false;
          input(session, hand, detected.worldLandmarks?.[0], now);
        } else if (!session.lost && now - session.lastHand > 420) {
          session.lost = true;
          if (!session.pinching) session.armed = false;
          session.pinchFrames = 0;
          session.pose = session.candidate = "neutral";
          onLost();
        }
      }
    }
    session.frame = requestAnimationFrame(time => track(session, time));
  }

  async function start() {
    if (current) return;
    if (!window.isSecureContext) {
      onStatus("insecure");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onStatus("unavailable");
      return;
    }
    const session = {
      stream: null, detector: null, frame: 0, lastFrame: 0, videoTime: -1, lastHand: 0, lost: true,
      candidate: "neutral", pose: "neutral", since: 0, armed: false, pinching: false, pinchFrames: 0, change: null,
      heartSince: 0, lastHeartFire: -2000, timeout: 0, hasFrames: false, detectionErrors: 0
    };
    function watchStartup(ms, status) {
      clearTimeout(session.timeout);
      session.timeout = setTimeout(() => {
        if (current === session) stop(status);
      }, ms);
    }

    current = session;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute("webkit-playsinline", "");
    onStatus("requesting");
    watchStartup(26000, "permission-timeout");
    let phase = "requesting";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "user" },
          width: { ideal: pocketCamera ? 480 : 640 },
          height: { ideal: pocketCamera ? 360 : 480 },
          frameRate: { ideal: 24, max: 30 }
        },
        audio: false
      });
      if (current !== session) { stream.getTracks().forEach(track => track.stop()); return; }
      session.stream = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (current === session) stop("interrupted");
      }, { once: true });
      phase = "camera-start";
      onStatus("starting");
      watchStartup(9000, "camera-start");
      video.srcObject = stream;
      await video.play();
      if (current !== session) return;
      phase = "model";
      onStatus("loading");
      watchStartup(60000, "model-timeout");
      const { FilesetResolver, HandLandmarker } = await import(vision + "/vision_bundle.mjs");
      if (current !== session) return;
      const assets = await FilesetResolver.forVisionTasks(vision);
      if (current !== session) return;
      const detector = await HandLandmarker.createFromOptions(assets, {
        baseOptions: { modelAssetPath: model }, runningMode: "VIDEO", numHands: 2
      });
      if (current !== session) { detector.close(); return; }
      session.detector = detector;
      watchStartup(8500, "camera-start");
      session.frame = requestAnimationFrame(time => track(session, time));
    } catch (error) {
      if (current !== session) return;
      console.warn("Hand tracking startup did not complete.", phase, error);
      const byName = {
        NotAllowedError: "denied", SecurityError: "denied",
        NotFoundError: "missing", NotReadableError: "busy",
        OverconstrainedError: "camera-start", AbortError: "camera-start"
      };
      stop(phase === "requesting" ? byName[error?.name] || "camera-start" : phase);
    }
  }
  return { start, stop, get running() { return Boolean(current); } };
}
