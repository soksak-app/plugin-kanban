import type { BuildOptions } from "esbuild";

export function buildOptions(root: string): BuildOptions & { entryPoints: Record<string, string>; outdir: string };
