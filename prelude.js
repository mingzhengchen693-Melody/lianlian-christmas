import { createPreludeSky } from "./prelude-stars.js?v=2";

export function createChristmasPrelude(root, { prepareAudio, toggleCamera, onLeave, onEnter }) {
  const part = name => root.querySelector("#prelude-" + name);
  const cameraButton = part("camera");
  const title = part("title");
  const instruction = part("instruction");
  const step = part("step");
  const envelope = part("envelope");
  const cursor = part("cursor");
  const prompt = part("prompt");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let phase = "stars", animationTimer;
  let holdTimer;
  let cameraStatus = "off";

  const paper = document.createElement("span");
  paper.className = "envelope-letter";
  paper.setAttribute("aria-hidden", "true");
  const address = document.createElement("strong");
  address.textContent = "恋恋亲启";
  paper.append(address);
  const sender = document.createElement("small");
  sender.textContent = "CMZ ♡ LL";
  paper.append(sender);
  envelope.prepend(paper);

  const sky = createPreludeSky(part("sky"), ({ x, y }) => {
    envelope.style.setProperty("--envelope-x", x + "px");
    envelope.style.setProperty("--envelope-y", y + "px");
  });

  const appBrowserHint = /MicroMessenger/i.test(navigator.userAgent)
    ? " 可以点微信右上角，用系统浏览器打开。"
    : "";
  const cameraErrors = {
    denied: "请在浏览器的网站设置里允许摄像头。也可以直接点按。" + appBrowserHint,
    missing: "当前没有可用的摄像头，可以点按继续。",
    busy: "摄像头正在被占用，可以点按继续。",
    model: "手势识别加载失败，可以刷新后重试。",
    "model-timeout": "手势模型加载超时，可以检查网络后重试。",
    insecure: "摄像头需要 HTTPS，请用 GitHub Pages 链接打开。",
    unavailable: "当前浏览器无法开启摄像头。也可以点按继续。" + appBrowserHint,
    "permission-timeout": "等待摄像头权限超时，可以重新开启。" + appBrowserHint,
    "camera-start": "摄像头暂时没有画面，可以点按继续。" + appBrowserHint,
    processing: "摄像头画面处理失败，可以重新开启手势。",
    interrupted: "手势已暂停，可以重新开启。"
  };
  const cameraProgress = {
    requesting: "请允许浏览器使用摄像头。",
    starting: "正在等摄像头画面…",
    loading: "正在从本站加载手势识别…"
  };
  function updateInstruction() {
    if (cameraErrors[cameraStatus]) {
      instruction.textContent = cameraErrors[cameraStatus];
      return;
    }
    if (cameraProgress[cameraStatus]) {
      instruction.textContent = cameraProgress[cameraStatus];
      return;
    }
    instruction.textContent = {
      stars: "握拳，看看星光会拼成什么。",
      gathering: "星光正在聚拢。",
      sleigh: "捏住信封，再张开两指。"
    }[phase] || "";
  }

  function setPhase(next) {
    phase = next;
    root.dataset.phase = next;
    updateInstruction();
  }

  function gather() {
    if (phase !== "stars") return;
    setPhase("gathering");
    step.hidden = true;
    sky.gather();
    animationTimer = setTimeout(() => {
      setPhase("sleigh");
      title.textContent = "给恋恋的信到了";
      envelope.hidden = false;
      envelope.disabled = false;
      step.hidden = false;
      step.textContent = "点按拆信";
    }, motion.matches ? 80 : 1760);
  }

  function open() {
    if (phase !== "sleigh") return;
    releaseEnvelope();
    prepareAudio();
    setPhase("opening");
    root.inert = true;
    sky.openLetter();
    envelope.disabled = true;
    prompt.hidden = true;
    cursor.hidden = true;
    animationTimer = setTimeout(() => {
      const sleighStars = sky.takeSleighStars();
      setPhase("leaving");
      onLeave(sleighStars);
      animationTimer = setTimeout(() => {
        root.hidden = true;
        setPhase("done");
        onEnter();
      }, motion.matches ? 80 : 540);
    }, motion.matches ? 100 : 1440);
  }

  function releaseEnvelope() {
    clearTimeout(holdTimer);
    delete root.dataset.envelopeHeld;
  }

  function holdWithHand() {
    root.dataset.envelopeHeld = "hand";
    holdTimer = setTimeout(open, 840);
  }

  step.addEventListener("click", () => {
    if (phase === "stars") gather();
    else if (phase === "sleigh") open();
  });
  envelope.addEventListener("pointerdown", event => {
    if (phase === "sleigh" && event.button === 0 && root.dataset.envelopeHeld !== "hand") {
      root.dataset.envelopeHeld = "pointer";
    }
  });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
    envelope.addEventListener(type, () => {
      if (root.dataset.envelopeHeld === "pointer") releaseEnvelope();
    });
  }
  envelope.addEventListener("click", open);
  cameraButton.addEventListener("click", toggleCamera);

  return {
    get active() { return phase !== "done"; },
    onHand(hand) {
      if (phase === "stars" || phase === "sleigh") {
        cursor.hidden = false;
        cursor.style.left = Math.max(12, Math.min(innerWidth-12, hand.x*innerWidth)) + "px";
        cursor.style.top = Math.max(12, Math.min(innerHeight-12, hand.y*innerHeight)) + "px";
      } else cursor.hidden = true;
      if (phase === "stars" && hand.action === "fist") gather();
      else if (phase === "sleigh" && hand.action === "grab" && root.dataset.envelopeHeld !== "hand") holdWithHand();
      else if (phase === "sleigh" && root.dataset.envelopeHeld === "hand" && !hand.pinching) open();
    },
    onLost() { cursor.hidden = true; },
    setCameraStatus(status, running) {
      if (phase === "done") return;
      cameraStatus = status;
      cameraButton.textContent = running ? (status === "ready" ? "关闭手势" : "取消开启") : "开启手势";
      cameraButton.setAttribute("aria-pressed", String(running));
      updateInstruction();
    },
    dispose() {
      phase = "done";
      releaseEnvelope();
      clearTimeout(animationTimer);
      sky.dispose();
    }
  };
}
