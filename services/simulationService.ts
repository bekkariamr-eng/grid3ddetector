
import { DipType, SimulationConfig, SimulationDataPoint, AnalysisResult, SimulationMode, Phasor } from '../types';
import { calculatePhasorDFT, calculateSymmetricalComponents, Complex, toRad } from './mathUtils';

const FS = 3200; // Sampling Frequency
const F0 = 50;   // Fundamental Frequency
const SQRT3 = Math.sqrt(3);

// Nominal Vectors
const NOMINAL = {
  A: { mag: 1.0, angle: 0 },
  B: { mag: 1.0, angle: -120 },
  C: { mag: 1.0, angle: 120 }
};

/**
 * Advanced Classification Algorithm using Symmetrical Components & Phase Signatures.
 * Follows concepts from Bollen's "Understanding Power Quality Problems".
 */
const classifyDip = (pa: Phasor, pb: Phasor, pc: Phasor): { type: string, confidence: number, sequence: {v0: number, v1: number, v2: number} } => {
  // 1. Convert to Complex Objects
  const Va = Complex.fromPolar(pa.magnitude, pa.angle);
  const Vb = Complex.fromPolar(pb.magnitude, pb.angle);
  const Vc = Complex.fromPolar(pc.magnitude, pc.angle);

  const mags = [Va.magnitude, Vb.magnitude, Vc.magnitude];
  const minMag = Math.min(...mags);
  
  // Thresholds
  const DIP_THRESHOLD = 0.9;
  const V0_THRESHOLD = 0.03; // Zero sequence threshold for ground detection
  const V2_THRESHOLD_RATIO = 0.05; // V2/V1 ratio for unbalance detection
  
  // --- Symmetrical Component Analysis ---
  const { v0, v1, v2 } = calculateSymmetricalComponents(Va, Vb, Vc);
  const seq = { v0: v0.magnitude, v1: v1.magnitude, v2: v2.magnitude };

  // --- STEP 1: Check for Normal Operation ---
  if (minMag > DIP_THRESHOLD) {
    return { type: "Normal / Nominal", confidence: 1.0, sequence: seq };
  }

  // --- STEP 2: Type A (Symmetrical) Detection ---
  // If Negative Sequence is negligible compared to Positive, it's balanced.
  const unbalanceRatio = v2.magnitude / (v1.magnitude + 0.0001);
  
  if (unbalanceRatio < V2_THRESHOLD_RATIO) {
    return { type: "Type A (Symmetrical 3-Phase)", confidence: 0.99, sequence: seq };
  }

  // --- STEP 3: Ground Fault Discrimination (V0 Check) ---
  // Zero Sequence implies a path to ground (or severe manipulation).
  const hasZeroSeq = v0.magnitude > V0_THRESHOLD;

  // Count deep sags for topology
  const phases = [
    { name: 'A', mag: Va.magnitude, angle: Va.angle },
    { name: 'B', mag: Vb.magnitude, angle: Vb.angle },
    { name: 'C', mag: Vc.magnitude, angle: Vc.angle }
  ].sort((a, b) => a.mag - b.mag); // [Lowest, Middle, Highest]

  const numLow = phases.filter(p => p.mag < DIP_THRESHOLD).length;

  if (hasZeroSeq) {
    // --- Ground Faults (Type B, E) ---
    // Type B: Single Phase to Ground.
    // Type E: Two Phase to Ground.
    
    if (numLow === 1) {
      return { type: `Type B (1-Phase-Gnd [${phases[0].name}])`, confidence: 0.95, sequence: seq };
    } else if (numLow === 2) {
      return { type: "Type E (2-Phase-Gnd)", confidence: 0.90, sequence: seq };
    } else {
      // All 3 low but unbalanced with V0? Rare, possibly Type F/G evolving.
      return { type: "Type B/E Complex", confidence: 0.70, sequence: seq };
    }

  } else {
    // --- Isolated Faults or Propagation (Type C, D, F, G) ---
    // No Zero Sequence means likely Phase-to-Phase origin or Dy propagated.

    if (numLow === 3) {
        // Unbalanced 3-phase. Type F or G.
        // Type F: 1 Low, 2 High (Mid close to Max)
        // Type G: 2 Low, 1 High (Mid close to Min)
        
        const min = phases[0].mag;
        const mid = phases[1].mag;
        const max = phases[2].mag;
        
        const distToMax = max - mid;
        const distToMin = mid - min;
        
        if (distToMax < distToMin) {
            // Mid is grouped with Max => 2 Highs, 1 Low
            return { type: "Type F (Unbalanced 1-Low 2-High)", confidence: 0.90, sequence: seq };
        } else {
            // Mid is grouped with Min => 2 Lows, 1 High
            return { type: "Type G (Unbalanced 2-Low 1-High)", confidence: 0.90, sequence: seq };
        }
    } 
    else if (numLow === 2) {
      // Likely Type C (Phase-Phase).
      // Edge case: Type G where the 'High' phase is > 0.9
      const maxMag = phases[2].mag;
      if (maxMag < 0.98) {
         return { type: "Type G (2-Low 1-High Transition)", confidence: 0.85, sequence: seq };
      }
      return { type: "Type C (Phase-Phase)", confidence: 0.92, sequence: seq };
    } 
    else if (numLow === 1) {
      // Likely Type D (Propagation).
      // Edge case: Type F where the 'High' phases are > 0.9
      const maxMag = phases[2].mag;
      if (maxMag < 0.98) {
          return { type: "Type F (1-Low 2-High Transition)", confidence: 0.85, sequence: seq };
      }
      return { type: "Type D (Propagation)", confidence: 0.88, sequence: seq };
    }
    else if (numLow === 0) {
        // Should be caught by normal check, but if V2 is high:
        return { type: "Unbalanced Nominal", confidence: 0.6, sequence: seq };
    }
  }

  // Fallback
  return { type: "Unclassified Unbalanced", confidence: 0.5, sequence: seq };
};

export const runSimulation = (config: SimulationConfig): { 
  data: SimulationDataPoint[], 
  analysis: AnalysisResult 
} => {
  const { mode, type, depth, duration, manualVectors } = config;
  const totalTime = 0.4; 
  const faultStart = 0.1;
  const faultEnd = faultStart + duration;
  
  const tPoints: number[] = [];
  const vaPoints: number[] = [];
  const vbPoints: number[] = [];
  const vcPoints: number[] = [];

  // Base Nominal (Pre-fault)
  const vNomA = Complex.fromPolar(NOMINAL.A.mag, NOMINAL.A.angle);
  const vNomB = Complex.fromPolar(NOMINAL.B.mag, NOMINAL.B.angle);
  const vNomC = Complex.fromPolar(NOMINAL.C.mag, NOMINAL.C.angle);

  let vFaultA = new Complex(vNomA.re, vNomA.im);
  let vFaultB = new Complex(vNomB.re, vNomB.im);
  let vFaultC = new Complex(vNomC.re, vNomC.im);

  if (mode === SimulationMode.MANUAL) {
    vFaultA = Complex.fromPolar(manualVectors.a.mag, manualVectors.a.angle);
    vFaultB = Complex.fromPolar(manualVectors.b.mag, manualVectors.b.angle);
    vFaultC = Complex.fromPolar(manualVectors.c.mag, manualVectors.c.angle);
  } else {
    // Preset Algorithms (Types A-G)
    const V = depth; 
    
    // Note: We reconstruct these using Complex class for cleaner code
    switch (type) {
      case DipType.A: 
        vFaultA = new Complex(V, 0);
        vFaultB = new Complex(-0.5 * V, -0.5 * SQRT3 * V);
        vFaultC = new Complex(-0.5 * V, 0.5 * SQRT3 * V);
        break;
      case DipType.B: 
        vFaultA = new Complex(V, 0);
        vFaultB = vNomB;
        vFaultC = vNomC;
        break;
      case DipType.C: 
        vFaultA = vNomA;
        vFaultB = new Complex(-0.5, -0.5 * SQRT3 * V);
        vFaultC = new Complex(-0.5, 0.5 * SQRT3 * V);
        break;
      case DipType.D: 
        vFaultA = new Complex(V, 0);
        vFaultB = new Complex(-0.5 * V, -0.5 * SQRT3);
        vFaultC = new Complex(-0.5 * V, 0.5 * SQRT3);
        break;
      case DipType.E: 
        vFaultA = vNomA;
        vFaultB = new Complex(-0.5 * V, -0.5 * SQRT3 * V);
        vFaultC = new Complex(-0.5 * V, 0.5 * SQRT3 * V);
        break;
      case DipType.F: 
        {
          const scaleF = 1 - (1 - V) / 3;
          vFaultA = new Complex(V, 0);
          vFaultB = new Complex(-0.5 * V, -0.5 * SQRT3 * scaleF);
          vFaultC = new Complex(-0.5 * V, 0.5 * SQRT3 * scaleF);
        }
        break;
      case DipType.G: 
        {
          const Vg = (2 + V) / 3;
          vFaultA = new Complex(Vg, 0);
          vFaultB = new Complex(-0.5 * Vg, -0.5 * SQRT3 * V);
          vFaultC = new Complex(-0.5 * Vg, 0.5 * SQRT3 * V);
        }
        break;
    }
  }

  // Generate Waveforms
  for (let t = 0; t < totalTime; t += 1/FS) {
    const isFault = t >= faultStart && t <= faultEnd;
    
    const cA = isFault ? vFaultA : vNomA;
    const cB = isFault ? vFaultB : vNomB;
    const cC = isFault ? vFaultC : vNomC;

    const va = cA.magnitude * Math.cos(2 * Math.PI * F0 * t + toRad(cA.angle));
    const vb = cB.magnitude * Math.cos(2 * Math.PI * F0 * t + toRad(cB.angle));
    const vc = cC.magnitude * Math.cos(2 * Math.PI * F0 * t + toRad(cC.angle));

    tPoints.push(t);
    vaPoints.push(va);
    vbPoints.push(vb);
    vcPoints.push(vc);
  }

  // --- DSP Analysis (FFT-based Phasor Extraction) ---
  const analysisWindowSize = Math.floor(FS / F0); // 1 cycle
  // Sample from middle of fault
  const midFaultIdx = Math.floor((faultStart + (duration / 2)) * FS);
  const startIdx = midFaultIdx - Math.floor(analysisWindowSize / 2);
  const endIdx = startIdx + analysisWindowSize;

  const safeStart = Math.max(0, startIdx);
  const safeEnd = Math.min(vaPoints.length, endIdx);
  
  const windowVa = vaPoints.slice(safeStart, safeEnd);
  const windowVb = vbPoints.slice(safeStart, safeEnd);
  const windowVc = vcPoints.slice(safeStart, safeEnd);
  const windowTime = tPoints.slice(safeStart, safeEnd);

  const phasorA = calculatePhasorDFT(windowVa, windowTime, F0);
  const phasorB = calculatePhasorDFT(windowVb, windowTime, F0);
  const phasorC = calculatePhasorDFT(windowVc, windowTime, F0);

  const classificationResult = classifyDip(phasorA, phasorB, phasorC);

  return {
    data: tPoints.map((t, i) => ({
      time: t,
      va: vaPoints[i],
      vb: vbPoints[i],
      vc: vcPoints[i]
    })),
    analysis: {
      phasors: { a: phasorA, b: phasorB, c: phasorC },
      sequence: classificationResult.sequence,
      classification: classificationResult.type,
      confidence: classificationResult.confidence,
      rmsValues: [phasorA.magnitude, phasorB.magnitude, phasorC.magnitude]
    }
  };
};
