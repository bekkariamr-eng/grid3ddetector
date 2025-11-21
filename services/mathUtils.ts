
/**
 * Converts degrees to radians
 */
export const toRad = (deg: number): number => (deg * Math.PI) / 180;

/**
 * Converts radians to degrees
 */
export const toDeg = (rad: number): number => (rad * 180) / Math.PI;

export class Complex {
  re: number;
  im: number;

  constructor(re: number, im: number) {
    this.re = re;
    this.im = im;
  }

  static fromPolar(mag: number, angleDeg: number): Complex {
    return new Complex(
      mag * Math.cos(toRad(angleDeg)),
      mag * Math.sin(toRad(angleDeg))
    );
  }

  add(c: Complex): Complex {
    return new Complex(this.re + c.re, this.im + c.im);
  }

  sub(c: Complex): Complex {
    return new Complex(this.re - c.re, this.im - c.im);
  }

  mul(c: Complex | number): Complex {
    if (typeof c === 'number') {
      return new Complex(this.re * c, this.im * c);
    }
    return new Complex(
      this.re * c.re - this.im * c.im,
      this.re * c.im + this.im * c.re
    );
  }
  
  div(c: Complex | number): Complex {
      if (typeof c === 'number') {
          return new Complex(this.re / c, this.im / c);
      }
      const denominator = c.re * c.re + c.im * c.im;
      return new Complex(
          (this.re * c.re + this.im * c.im) / denominator,
          (this.im * c.re - this.re * c.im) / denominator
      );
  }

  get magnitude(): number {
    return Math.sqrt(this.re * this.re + this.im * this.im);
  }

  get angle(): number {
    return toDeg(Math.atan2(this.im, this.re));
  }
}

/**
 * Performs a Discrete Fourier Transform for a specific frequency on a signal window.
 * This acts as a targeted FFT to extract the fundamental phasor.
 */
export const calculatePhasorDFT = (
  signal: number[],
  time: number[],
  targetFreq: number
): { magnitude: number; angle: number; real: number; imag: number } => {
  const N = signal.length;
  let realSum = 0;
  let imagSum = 0;

  for (let i = 0; i < N; i++) {
    const t = time[i];
    const theta = 2 * Math.PI * targetFreq * t;
    realSum += signal[i] * Math.cos(theta);
    // Standard Fourier Transform definition uses e^(-j*theta) = cos(theta) - j*sin(theta)
    imagSum += signal[i] * -Math.sin(theta); 
  }

  // Normalize (2/N for peak magnitude of a sinusoid)
  const real = (realSum * 2) / N;
  const imag = (imagSum * 2) / N; 

  const c = new Complex(real, imag);
  return { magnitude: c.magnitude, angle: c.angle, real: c.re, imag: c.im };
};

/**
 * Calculates Symmetrical Components (Zero, Positive, Negative sequences)
 * V0 = 1/3 (Va + Vb + Vc)
 * V1 = 1/3 (Va + a*Vb + a^2*Vc)
 * V2 = 1/3 (Va + a^2*Vb + a*Vc)
 */
export const calculateSymmetricalComponents = (
  Va: Complex,
  Vb: Complex,
  Vc: Complex
): { v0: Complex; v1: Complex; v2: Complex } => {
  const a = Complex.fromPolar(1, 120);
  const a2 = Complex.fromPolar(1, 240);

  const v0 = Va.add(Vb).add(Vc).div(3);
  const v1 = Va.add(a.mul(Vb)).add(a2.mul(Vc)).div(3);
  const v2 = Va.add(a2.mul(Vb)).add(a.mul(Vc)).div(3);

  return { v0, v1, v2 };
};
