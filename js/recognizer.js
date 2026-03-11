export function recognizeSign(handLandmarks, faceLandmarks, prevState) {
  if (!handLandmarks) return { sign: prevState.sign, state: prevState };

  let detectedSign = prevState.sign || null;

  // === LANDMARKS ===
  const palmBase = handLandmarks[0];   // paume
  const middleBase = handLandmarks[9]; // base du majeur (plus stable)

  // === VECTEUR DIRECTION ===
  const dx = middleBase.x - palmBase.x;
  const dy = middleBase.y - palmBase.y;
  const dz = middleBase.z - palmBase.z;

  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  const absDz = Math.abs(dz);

  // === SEUILS DE SÉPARATION ===
  const thresholdXY = 0.05; // séparation entre X et Y
  const thresholdZ = 0.02;  // plus tolérant pour l’axe Z

  // === DÉTECTION AXE DOMINANT ===
  if (absDx > absDy + thresholdXY && absDx > absDz + thresholdZ) {
    detectedSign = dx > 0 ? "Main → Axe X (Droite)" : "Main → Axe X (Gauche)";
  } else if (absDy > absDx + thresholdXY && absDy > absDz + thresholdZ) {
    detectedSign = dy > 0 ? "Main → Axe Y (Bas)" : "Main → Axe Y (Haut)";
  } else if (absDz > absDx + thresholdZ && absDz > absDy + thresholdZ) {
    // axe Z renforcé avec un seuil plus bas
    detectedSign = dz > 0 ? "Main → Axe Z (Arrière)" : "Main → Axe Z (Avant)";
  }

  return { sign: detectedSign, state: { sign: detectedSign } };
}
