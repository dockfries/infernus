import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { API, flattenDiagnosticMessage, type Diagnostic } from "typescript/sync";

function reportDiagnostics(diagnostics: readonly Diagnostic[]) {
  diagnostics.slice(0, 10).forEach((diagnostic) => {
    const message = flattenDiagnosticMessage(diagnostic, "\n");

    if (diagnostic.fileName && diagnostic.startPosition) {
      const { line, character } = diagnostic.startPosition;
      console.log(`${diagnostic.fileName} (${line + 1},${character + 1}): ${message}`);
    } else {
      console.log(message);
    }
  });
}

export function typeCheck(packageName?: string) {
  const start = Date.now();

  console.log(packageName ? `Type-checking ${packageName}...` : "Type-checking all packages...");

  const sharedDepPkgs = [
    "colandreas",
    "drift-detection",
    "filterscript",
    "nex-ac",
    "weapon-config",
  ];

  const configPath = path.resolve(process.cwd(), "tsconfig.json");
  const configFile = JSON.parse(fs.readFileSync(configPath, "utf8"));

  if (packageName) {
    const includePkgs = new Set([`packages/${packageName}/src/**/*.ts`]);

    if (packageName === "core") {
      includePkgs.add("packages/streamer/src/**/*.ts");
    }

    if (sharedDepPkgs.includes(packageName)) {
      includePkgs.add("packages/shared/src/**/*.ts");
    }

    configFile.include = Array.from(includePkgs);
  }

  const api = new API();

  try {
    const parsedConfig = api.parseJsonConfigFileContent(configFile, { configFileName: configPath });
    const parsedConfigDiagnostics = parsedConfig.errors;

    if (parsedConfigDiagnostics.length > 0) {
      reportDiagnostics(parsedConfigDiagnostics);
      const totalSec = ((Date.now() - start) / 1000).toFixed(2) + "s";
      throw new Error(`Type-check failed in ${totalSec}`);
    }

    const program = api.createProgram(parsedConfig.fileNames, parsedConfig.options);

    try {
      const diagnostics = [
        ...program.getGlobalDiagnostics(),
        ...program.getProgramDiagnostics(),
        ...program.getSyntacticDiagnostics(),
        ...program.getSemanticDiagnostics(),
      ];

      const totalSec = ((Date.now() - start) / 1000).toFixed(2) + "s";

      if (diagnostics.length > 0) {
        reportDiagnostics(diagnostics);
        throw new Error(`Type-check failed in ${totalSec}`);
      }

      console.log(`Type-check Finished in ${totalSec}`);
    } finally {
      program.dispose();
    }
  } finally {
    api.close();
  }
}

// Run as a script (`tsx scripts/type-check.ts [packageName]`), and stay inert
// when imported, which is how `share.ts` runs it before every build. Without
// this the documented command started node, imported nothing and exited 0,
// reporting a pass that never happened.
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  typeCheck(process.argv[2]);
}
