// 앱 검사의 설치: 이 플러그인의 release와 엔진 sidecar의 release를 로컬 registry 폴더에 올리고, 버리는 설정 폴더에
// sok으로 설치한다. registry build가 읽는 GitHub releases API는 kit의 stub이 로컬에서 답하므로 네트워크를 읽지 않는다.
// 사용: node scripts/check-app/install.mjs --sok <앱의 sok> --work <폴더> --plugin <tgz> --sidecar <tgz>
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { startGithubStub } from "@soksak/kit/github-stub";

const { values } = parseArgs({
  options: { sok: { type: "string" }, work: { type: "string" }, plugin: { type: "string" }, sidecar: { type: "string" } },
});
for (const name of ["sok", "work", "plugin", "sidecar"]) {
  if (!values[name]) throw new Error(`install.mjs: --${name} is required`);
}
const SOK = resolve(values.sok);
const WORK = resolve(values.work);
const CONFIG = join(WORK, "config");
const PLUGIN = resolve(values.plugin);
const SIDECAR = resolve(values.sidecar);
const PLATFORM = `${process.platform}-${process.arch}`;

const sok = (...args) => execFileSync(SOK, ["--config-dir", CONFIG, ...args], { encoding: "utf8" });
const sokWith = (args, env) =>
  new Promise((done, fail) =>
    execFile(SOK, ["--config-dir", CONFIG, ...args], { encoding: "utf8", env: { ...process.env, ...env } }, (error, stdout, stderr) =>
      error ? fail(new Error(`sok ${args.join(" ")} failed: ${stderr || error.message}`)) : done(stdout),
    ),
  );
const entryOf = (release, path) => execFileSync("tar", ["-xzOf", release, `package/${path}`], { encoding: "utf8" });
const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

rmSync(WORK, { recursive: true, force: true });
const registry = join(WORK, "registry");
mkdirSync(join(registry, "plugins"), { recursive: true });
mkdirSync(join(registry, "sidecars"), { recursive: true });
mkdirSync(CONFIG, { recursive: true });
// 되돌린 release는 없다
writeFileSync(join(registry, "revoked.json"), `${JSON.stringify({ plugins: [], sidecars: [], core: [] }, null, 2)}\n`);

const sidecarPkg = JSON.parse(entryOf(SIDECAR, "package.json"));
writeFileSync(
  join(registry, "sidecars", `${sidecarPkg.name.replace(/^@/, "").replace("/", "-")}.json`),
  `${JSON.stringify(
    {
      name: sidecarPkg.name,
      repository: "https://github.com/polyspec/flowmark-engine",
      versions: [{ version: sidecarPkg.version, protocol: 1, releases: { [PLATFORM]: { url: `file://${SIDECAR}`, sha256: sha256(SIDECAR) } } }],
    },
    null,
    2,
  )}\n`,
);

const pkg = JSON.parse(entryOf(PLUGIN, "package.json"));
const manifest = JSON.parse(entryOf(PLUGIN, "plugin.json"));
writeFileSync(
  join(registry, "plugins", `${manifest.id}.json`),
  `${JSON.stringify(
    {
      id: manifest.id,
      package: pkg.name,
      name: manifest.name,
      description: manifest.description,
      license: pkg.license ?? "MIT",
      repository: "https://github.com/soksak-app/plugin-kanban",
      versions: [
        {
          version: pkg.version,
          release: { url: `file://${PLUGIN}`, sha256: sha256(PLUGIN) },
          engines: pkg.engines,
          sidecars: manifest.dependencies ?? {},
        },
      ],
    },
    null,
    2,
  )}\n`,
);

const github = join(WORK, "github");
mkdirSync(join(github, "releases"), { recursive: true });
for (const release of [PLUGIN, SIDECAR]) copyFileSync(release, join(github, "releases", basename(release)));
const stub = await startGithubStub(github);
try {
  await sokWith(["registry", "build", registry], { SOK_GITHUB_API: stub.address });
} finally {
  await stub.close();
}
sok("registry", "use", join(registry, "index.json"));
sok("plugin", "install", manifest.id);
if (!existsSync(join(CONFIG, "plugins"))) throw new Error(`install.mjs: sok installed no plugin folder in ${CONFIG}`);
process.stdout.write(`install.mjs: ${readdirSync(join(CONFIG, "plugins")).sort().join(", ")} installed in ${CONFIG}\n`);
