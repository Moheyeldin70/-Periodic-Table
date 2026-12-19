export type OrbitalType = '1s' | '2s' | '2pz' | '2px' | '2py' | '3dz2' | '3dxy' | '4fz3';

export interface OrbitalInfo {
  id: OrbitalType;
  label: string;
  quantumNumbers: string;
  shape: string;
  nodes: string;
  description: string;
}

export const ORBITAL_CATALOG: OrbitalInfo[] = [
  {
    id: '1s',
    label: '1s',
    quantumNumbers: 'n=1, ℓ=0, mℓ=0',
    shape: 'Spherical',
    nodes: '0 radial, 0 angular',
    description: 'Spherically symmetric electron probability density highest near the nucleus.',
  },
  {
    id: '2s',
    label: '2s',
    quantumNumbers: 'n=2, ℓ=0, mℓ=0',
    shape: 'Spherical with radial node',
    nodes: '1 radial, 0 angular',
    description: 'Two concentric spherical regions of probability separated by a zero-density radial node.',
  },
  {
    id: '2pz',
    label: '2p_z',
    quantumNumbers: 'n=2, ℓ=1, mℓ=0',
    shape: 'Dumbbell along z-axis',
    nodes: '0 radial, 1 nodal plane (xy)',
    description: 'Two opposite-phase lobes aligned on the z-axis separated by the xy nodal plane.',
  },
  {
    id: '2px',
    label: '2p_x',
    quantumNumbers: 'n=2, ℓ=1',
    shape: 'Dumbbell along x-axis',
    nodes: '0 radial, 1 nodal plane (yz)',
    description: 'Two opposite-phase lobes aligned along the x-axis.',
  },
  {
    id: '2py',
    label: '2p_y',
    quantumNumbers: 'n=2, ℓ=1',
    shape: 'Dumbbell along y-axis',
    nodes: '0 radial, 1 nodal plane (xz)',
    description: 'Two opposite-phase lobes aligned along the y-axis.',
  },
  {
    id: '3dz2',
    label: '3d_z²',
    quantumNumbers: 'n=3, ℓ=2, mℓ=0',
    shape: 'Axial lobes + equatorial torus',
    nodes: '2 conical nodal surfaces',
    description: 'Characteristic z-axis lobes encircled by an opposite-phase ring in the xy plane.',
  },
  {
    id: '3dxy',
    label: '3d_xy',
    quantumNumbers: 'n=3, ℓ=2',
    shape: 'Cloverleaf (4 lobes)',
    nodes: '2 planar nodes (xz, yz)',
    description: 'Four alternating-phase lobes lying between the x and y axes.',
  },
  {
    id: '4fz3',
    label: '4f_z³',
    quantumNumbers: 'n=4, ℓ=3, mℓ=0',
    shape: 'Axial lobes + double torus',
    nodes: '3 angular nodal surfaces',
    description: 'Complex multi-lobed f-orbital typical of lanthanide and actinide valence chemistry.',
  },
];

export interface ExcitedStateNote {
  transition: string;
  wavelengthNm: string;
  emission: string;
  source: string;
}

/** Reliable, textbook-verified prominent optical emission / excited-state transitions (NIST ASD). */
export const EXCITED_STATE_NOTES: Record<number, ExcitedStateNote> = {
  1: { transition: 'n=3 → n=2 (Balmer Hα)', wavelengthNm: '656.3 nm', emission: 'Crimson red', source: 'NIST ASD' },
  2: { transition: '1s3d → 1s2p (D₃ line)', wavelengthNm: '587.6 nm', emission: 'Bright yellow', source: 'NIST ASD' },
  3: { transition: '2p → 2s resonance', wavelengthNm: '670.8 nm', emission: 'Carmine red flame', source: 'NIST ASD' },
  10: { transition: '3p → 3s manifold', wavelengthNm: '585–640 nm', emission: 'Red-orange discharge', source: 'NIST ASD' },
  11: { transition: '3p → 3s (D₁/D₂ doublet)', wavelengthNm: '589.0 / 589.6 nm', emission: 'Intense yellow flame', source: 'NIST ASD' },
  19: { transition: '4p → 4s resonance', wavelengthNm: '766.5 / 769.9 nm', emission: 'Violet-lilac flame', source: 'NIST ASD' },
  20: { transition: '4p → 4s singlet', wavelengthNm: '422.7 nm (plus orange bands)', emission: 'Brick-red flame', source: 'NIST ASD' },
  29: { transition: '3d⁹4s4p → 3d¹⁰4s', wavelengthNm: '510–578 nm', emission: 'Blue-green flame', source: 'NIST ASD' },
  80: { transition: '6s6p → 6s²', wavelengthNm: '253.7 nm (UV) / 435.8 nm', emission: 'Blue-violet + UV', source: 'NIST ASD' },
};
