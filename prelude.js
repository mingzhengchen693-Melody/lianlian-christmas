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
  let cameraStatus = "off";

  const sky = createPreludeSky(part("sky"), ({ x, y }) => {
    envelope.style.setProperty("--envelope-x", x + "px");
    envelope.style.setProperty("--envelope-y", y + "px");
  });

  const cameraErrors = {
    denied: "允许摄像头后就能用手势，也可以直接点按。",
    missing: "当前没有可用的摄像头，可以点按继续。",
    busy: "摄像头正在被占用，可以点按继续。",
    model: "手势识别加载失败，可以点按继续。",
    unavailable: "当前浏览器无法开启摄像头，可以点按继续。",
    interrupted: "手势已暂停，可以重新开启。"
  };
  function updateInstruction() {
    if (cameraErrors[cameraStatus]) {
      instruction.textContent = cameraErrors[cameraStatus];
      return;
    }
    if (cameraStatus === "requesting" || cameraStatus === "loading") {
      instruction.textContent = cameraStatus === "requesting" ? "请允许摄像头，或者点按继续。" : "正在加载手势识别…";
      return;
    }
    instruction.textContent = {
      stars: "握拳，看看星光会拼成什么。",
      gathering: "星光正在聚拢。",
      sleigh: "捏合拇指和食指，拆信开启圣诞夜。"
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
    }, motion.matches ? 70 : 930);
  }

  step.addEventListener("click", () => {
    if (phase === "stars") gather();
    else if (phase === "sleigh") open();
  });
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
      else if (phase === "sleigh" && hand.action === "grab") open();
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
      clearTimeout(animationTimer);
      sky.dispose();
    }
  };
}
