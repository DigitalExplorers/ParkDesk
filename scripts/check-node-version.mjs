const requiredMajor = 20;

const version = process.versions.node;
const [majorStr] = version.split(".");
const major = Number(majorStr);

if (!Number.isFinite(major) || major < requiredMajor) {
  console.error(
    `Node ${requiredMajor}+ is required. Detected: ${version}. ` +
      `Run "nvm use" (see .nvmrc) and reinstall dependencies.`
  );
  process.exit(1);
}

console.log(`Node version OK: ${version}`);

