// The same pinned Hand Landmarker assets as the original particle project.
const vision = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";
const model = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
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

  function stop(message = "off") {
    const session = current;
    current = null;
    if (session) {
      cancelAnimationFrame(session.frame);
      session.stream?.getTracks().forEach(track => track.stop());
      session.detector?.close();
      video.pause();
      video.srcObject = null;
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
    if (video.readyState >= 2 && video.currentTime !== session.videoTime && now - session.lastFrame >= 55) {
      session.lastFrame = now;
      session.videoTime = video.currentTime;
      try {
        const detected = session.detector.detectForVideo(video, now);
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
            session.armed = session.pinching = false;
            session.pinchFrames = 0;
            session.pose = session.candidate = "neutral";
            onLost();
          }
        }
      } catch {
        stop("interrupted");
        return;
      }
    }
    session.frame = requestAnimationFrame(time => track(session, time));
  }

  async function start() {
    if (current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      onStatus("unavailable");
      return;
    }
    const session = {
      stream: null, detector: null, frame: 0, lastFrame: 0, videoTime: -1, lastHand: 0, lost: true,
      candidate: "neutral", pose: "neutral", since: 0, armed: false, pinching: false, pinchFrames: 0, change: null,
      heartSince: 0, lastHeartFire: -2000
    };
    current = session;
    onStatus("requesting");
    let loadingModel = false;
    let timeout;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false
      });
      if (current !== session) { stream.getTracks().forEach(track => track.stop()); return; }
      session.stream = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (current === session) stop("interrupted");
      }, { once: true });
      video.srcObject = stream;
      await video.play();
      if (current !== session) return;
      loadingModel = true;
      onStatus("loading");
      timeout = setTimeout(() => { if (current === session) stop("model"); }, 22000);
      const { FilesetResolver, HandLandmarker } = await import(vision + "/vision_bundle.mjs");
      if (current !== session) return;
      const assets = await FilesetResolver.forVisionTasks(vision + "/wasm");
      if (current !== session) return;
      const detector = await HandLandmarker.createFromOptions(assets, {
        baseOptions: { modelAssetPath: model }, runningMode: "VIDEO", numHands: 2
      });
      if (current !== session) { detector.close(); return; }
      session.detector = detector;
      onStatus("ready");
      session.frame = requestAnimationFrame(time => track(session, time));
    } catch (error) {
      if (current !== session) return;
      const byName = { NotAllowedError: "denied", NotFoundError: "missing", NotReadableError: "busy" };
      stop(loadingModel ? "model" : byName[error.name] || "interrupted");
    } finally {
      clearTimeout(timeout);
    }
  }
  return { start, stop, get running() { return Boolean(current); } };
}
