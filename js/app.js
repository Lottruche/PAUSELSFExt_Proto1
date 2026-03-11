import { recognizeSign } from "./recognizer.js";

// =================== SETUP ===================
const videoElement = document.getElementById("video");
const canvasElement = document.getElementById("canvas");
const ctx = canvasElement.getContext("2d");

function syncCanvasSize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  if (canvasElement.width !== width || canvasElement.height !== height) {
    canvasElement.width = width;
    canvasElement.height = height;
  }
}

syncCanvasSize();
window.addEventListener("resize", syncCanvasSize);

// Connexions Mediapipe pour squelette main
const HAND_CONNECTIONS_CUSTOM = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Pouce
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],  // Majeur
  [0, 13], [13, 14], [14, 15], [15, 16],// Annulaire
  [0, 17], [17, 18], [18, 19], [19, 20],// Auriculaire
  [1, 5], [5, 9], [9, 13], [13, 17]     // Paume
];

// Connexions du visage depuis Mediapipe (définies dans face_mesh.min.js)
const FACEMESH_TESSELATION = window.FACEMESH_TESSELATION;

let lastFace = null;
let lastHands = [];
let lastSign = null;
let prevState = {};

// =================== HANDS ===================
const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 2,
  modelComplexity: 1,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

hands.onResults(onHandResults);

// =================== FACE ===================
const faceMesh = new FaceMesh({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
});

faceMesh.setOptions({
  maxNumFaces: 1,
  refineLandmarks: true,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

faceMesh.onResults(onFaceResults);

// =================== CAMERA ===================
const camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({ image: videoElement });
    await faceMesh.send({ image: videoElement });
  },
  width: window.innerWidth,
  height: window.innerHeight
});
camera.start();

// =================== CALLBACKS ===================
function onHandResults(results) {
  lastHands = results.multiHandLandmarks || [];

  if (lastHands.length > 0) {
    lastHands.forEach(hand => {
      const { sign, state } = recognizeSign(hand, lastFace, prevState);
      prevState = state;
      if (sign) {
        lastSign = sign;
      }
    });
  }

  renderOverlay();
}

function onFaceResults(results) {
  if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
    lastFace = results.multiFaceLandmarks[0];
  } else {
    lastFace = null;
  }

  renderOverlay();
}

function renderOverlay() {
  syncCanvasSize();

  ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);

  if (lastFace) {
    ctx.strokeStyle = "blue";
    ctx.lineWidth = 1;
    FACEMESH_TESSELATION.forEach(([i, j]) => {
      const x1 = (1 - lastFace[i].x) * canvasElement.width;
      const y1 = lastFace[i].y * canvasElement.height;
      const x2 = (1 - lastFace[j].x) * canvasElement.width;
      const y2 = lastFace[j].y * canvasElement.height;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    ctx.fillStyle = "cyan";
    lastFace.forEach(point => {
      const x = (1 - point.x) * canvasElement.width;
      const y = point.y * canvasElement.height;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, 2 * Math.PI);
      ctx.fill();
    });
  }

  if (lastHands.length > 0) {
    lastHands.forEach(hand => {
      ctx.strokeStyle = "blue";
      ctx.lineWidth = 3;
      HAND_CONNECTIONS_CUSTOM.forEach(([i, j]) => {
        ctx.beginPath();
        ctx.moveTo(
          (1 - hand[i].x) * canvasElement.width,
          hand[i].y * canvasElement.height
        );
        ctx.lineTo(
          (1 - hand[j].x) * canvasElement.width,
          hand[j].y * canvasElement.height
        );
        ctx.stroke();
      });

      ctx.fillStyle = "cyan";
      hand.forEach(point => {
        const x = (1 - point.x) * canvasElement.width;
        const y = point.y * canvasElement.height;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, 2 * Math.PI);
        ctx.fill();
      });
    });
  }

  if (lastSign) {
    ctx.fillStyle = "white";
    ctx.font = "32px Arial";
    ctx.fillText(lastSign, 50, 50);
  }
}
