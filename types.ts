
export enum DipType {
  A = 'A',
  B = 'B',
  C = 'C',
  D = 'D',
  E = 'E',
  F = 'F',
  G = 'G'
}

export enum SimulationMode {
  PRESET = 'PRESET',
  MANUAL = 'MANUAL'
}

export interface Phasor {
  magnitude: number;
  angle: number; // Degrees
  real: number;
  imag: number;
}

export interface SimulationDataPoint {
  time: number;
  va: number;
  vb: number;
  vc: number;
}

export interface AnalysisResult {
  phasors: {
    a: Phasor;
    b: Phasor;
    c: Phasor;
  };
  sequence: {
    v0: number; // Zero Sequence Mag
    v1: number; // Positive Sequence Mag
    v2: number; // Negative Sequence Mag
  };
  classification: string;
  confidence: number; // 0-1 score of how well it fits the class
  rmsValues: number[]; // [A, B, C]
}

export interface ManualVectorConfig {
  mag: number;
  angle: number;
}

export interface SimulationConfig {
  mode: SimulationMode;
  type: DipType;
  depth: number; // 0.0 to 1.0 (1.0 = no dip, 0.0 = blackout)
  duration: number; // seconds
  manualVectors: {
    a: ManualVectorConfig;
    b: ManualVectorConfig;
    c: ManualVectorConfig;
  };
}
