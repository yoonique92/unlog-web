import { existsSync } from "node:fs";
import * as nodeModule from "node:module";
import { fileURLToPath } from "node:url";

type ResolveContext = { parentURL?: string };
type ResolveResult = { url: string; shortCircuit?: boolean };
type NextResolve = (specifier: string, context: ResolveContext) => ResolveResult;
type RegisterHooks = (hooks: {
  resolve: (
    specifier: string,
    context: ResolveContext,
    nextResolve: NextResolve,
  ) => ResolveResult;
}) => void;

// Node에서 서버 코드를 바로 불러오도록 server-only와 확장자 없는 경로를 풀어준다.
export function registerServerModuleHooks() {
  const { registerHooks } = nodeModule as unknown as { registerHooks?: RegisterHooks };
  if (!registerHooks) {
    throw new Error("This verification script requires Node.js registerHooks support.");
  }

  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "server-only") {
        return { url: "data:text/javascript,export%20{}", shortCircuit: true };
      }

      try {
        return nextResolve(specifier, context);
      } catch (error) {
        const isLocalImport =
          specifier.startsWith(".") && context.parentURL?.startsWith("file:");
        if (isLocalImport && !specifier.endsWith(".ts")) {
          for (const suffix of [".ts", "/index.ts"]) {
            const candidate = new URL(`${specifier}${suffix}`, context.parentURL);
            if (existsSync(fileURLToPath(candidate))) {
              return { url: candidate.href, shortCircuit: true };
            }
          }
        }
        throw error;
      }
    },
  });
}
