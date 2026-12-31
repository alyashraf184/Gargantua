# Can the level be finished, and is it fair? From the main folder: bash lab/robot.sh
npx rolldown lab/robot.ts --file playtest-output/flip-robot.mjs --platform node --format esm > /dev/null 2>&1 && node playtest-output/flip-robot.mjs
