#!/usr/bin/env node
const { program } = require("commander");
const inquirer = require("inquirer");
const chalk = require("chalk");
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
// Helper to run shell commands
const runCommand = (cmd, silent = false) => {
  try {
    const output = execSync(cmd, { stdio: silent ? "pipe" : "inherit" });
    return silent ? output.toString().trim() : true;
  } catch (error) {
    return false;
  }
};
// Check if a tool is installed
const checkTool = (tool) => runCommand(`which ${tool}`, true) || runCommand(`where ${tool}`, true);
// Custom chalk styles
const success = chalk.green.bold;
const error = chalk.red.bold;
const warning = chalk.yellow;
const info = chalk.cyan;
const highlight = chalk.magenta.bold;
const promptStyle = chalk.blue;
const COMPOSE_FILES = ["compose.yaml", "compose.yml", "docker-compose.yaml", "docker-compose.yml"];
// Steps that did not work, named again at the end
const failed = [];
const fail = (what) => {
  failed.push(what);
  console.log(error(`✗ ${what}`));
};
const runStep = (cmd) => {
  if (!runCommand(cmd)) fail(`${cmd} failed`);
};
program.version(require("../package.json").version);
// Main CLI command
program
  .command("start")
  .description("Run startup checks for your project")
  .action(async () => {
    console.log(highlight("🚀 Starting DevKick checks..."));
    // Detect project type
    const hasCompose = COMPOSE_FILES.some((f) => fs.existsSync(f));
    let projectType;
    if (fs.existsSync("Dockerfile") || hasCompose) {
      projectType = "Docker";
    } else if (fs.existsSync("package.json")) {
      projectType = "Web";
    } else if (fs.existsSync("requirements.txt") || fs.existsSync("pyproject.toml")) {
      projectType = "Python";
    } else {
      const { type } = await inquirer.prompt([
        {
          type: "list",
          name: "type",
          message: warning("Couldn’t detect project type. What are you working on?"),
          choices: ["Docker", "Web", "Python"],
        },
      ]);
      projectType = type;
    }
    console.log(info(`Detected project: ${highlight(projectType)}`));
    // General checks
    if (fs.existsSync(".env")) {
      console.log(success("✓ Found .env file at ") + chalk.white(path.resolve(".env")));
    }
    if (checkTool("git")) {
      if (runCommand("git rev-parse --is-inside-work-tree", true)) {
        console.log(success("✓ Git repository detected"));
        if (runCommand("git status --porcelain", true)) {
          console.log(warning("  Uncommitted changes detected."));
        }
        const { pull } = await inquirer.prompt([
          { type: "confirm", name: "pull", message: promptStyle("  Pull updates from remote?") },
        ]);
        if (pull) runStep("git pull");
      } else {
        console.log(warning("No Git repository found."));
      }
    } else {
      fail("Git not installed");
    }
    // Project-specific checks
    if (projectType === "Docker") {
      if (checkTool("docker")) {
        if (runCommand("docker info", true)) {
          console.log(success("✓ Docker daemon is running"));
        } else {
          const { start } = await inquirer.prompt([
            { type: "confirm", name: "start", message: warning("Docker daemon not running. Start it?") },
          ]);
          if (start) {
            console.log(info("Please start Docker manually (e.g., Docker Desktop on Windows/Mac)."));
          }
        }
        if (hasCompose) {
          // docker-compose is the old standalone command, for machines without the compose plugin
          const composeCmd = runCommand("docker compose version", true) ? "docker compose" : "docker-compose";
          const { compose } = await inquirer.prompt([
            { type: "confirm", name: "compose", message: promptStyle(`Run ${composeCmd} up?`) },
          ]);
          if (compose) runStep(`${composeCmd} up -d`);
        }
      } else {
        fail("Docker not installed");
      }
    }
    if (projectType === "Web") {
      if (checkTool("node")) {
        console.log(success("✓ Node.js installed"));
        if (fs.existsSync("package.json")) {
          if (!fs.existsSync("node_modules")) {
            const { install } = await inquirer.prompt([
              { type: "confirm", name: "install", message: promptStyle("Install dependencies?") },
            ]);
            if (install) runStep("npm install");
          }
          const { start } = await inquirer.prompt([
            { type: "confirm", name: "start", message: promptStyle("Start the dev server?") },
          ]);
          if (start) runStep("npm start");
        } else {
          fail("No package.json found");
        }
      } else {
        fail("Node.js not installed");
      }
    }
    if (projectType === "Python") {
      if (checkTool("python3") || checkTool("python")) {
        console.log(success("✓ Python installed"));
        if (fs.existsSync("requirements.txt")) {
          const { install } = await inquirer.prompt([
            { type: "confirm", name: "install", message: promptStyle("Install Python dependencies?") },
          ]);
          if (install) runStep("pip install -r requirements.txt");
        }
        console.log(info("For virtual env, run: ") + chalk.white("python3 -m venv .venv && source .venv/bin/activate"));
      } else {
        fail("Python not installed");
      }
    }
    // Final utility
    if (checkTool("code")) {
      const { open } = await inquirer.prompt([
        { type: "confirm", name: "open", message: promptStyle("Open project in VS Code?") },
      ]);
      if (open) runStep("code .");
    }
    if (failed.length) {
      console.log(error(`✗ DevKick finished with ${failed.length} problem(s): ${failed.join("; ")}`));
      process.exitCode = 1;
    } else {
      console.log(success("✓ DevKick complete! Ready to code."));
    }
  });
program.parse(process.argv);

