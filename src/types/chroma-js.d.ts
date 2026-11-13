/**
 * Ambient type declarations for chroma-js.
 * Provides types when chroma-js is installed or being imported before @types/chroma-js is installed.
 */
declare module 'chroma-js' {
  export interface Color {
    hex(): string;
    rgb(): [number, number, number];
    rgba(): [number, number, number, number];
    hsl(): [number, number, number];
    brighten(value?: number): Color;
    darken(value?: number): Color;
    saturate(value?: number): Color;
    desaturate(value?: number): Color;
    luminance(): number;
    luminance(lum: number): Color;
  }

  export interface Scale<Out = Color> {
    (c: number): Out;
    domain(d?: number[]): Scale<Out>;
    mode(m: string): Scale<Out>;
    colors(c?: number): string[];
    classes(c: number | number[]): Scale<Out>;
  }

  interface ChromaStatic {
    (color: string | number | number[] | Color): Color;
    scale(colors?: Array<string | Color>): Scale<Color>;
    contrast(color1: string | Color, color2: string | Color): number;
    valid(color: any): boolean;
    distance(color1: string | Color, color2: string | Color): number;
    deltaE(color1: string | Color, color2: string | Color): number;
  }

  const chroma: ChromaStatic;
  export default chroma;
}

