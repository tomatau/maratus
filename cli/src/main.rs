mod clients;
mod commands;
mod config;
mod domains;
mod utils;

use clap::{CommandFactory, Parser, Subcommand};
use clients::package_manager::{self, USER_AGENT_VARIABLE};
use config::PackageManager;
use std::path::{Path, PathBuf};
use std::process::ExitCode;
use utils::{interrupt, process::Runner, terminal::help};

const CONFIG_FILE_VARIABLE: &str = "MARATUS_CONFIG_FILE";
const DEFAULT_CONFIG_FILE: &str = "maratus.json";
/// What a shell reports for a program that Ctrl-C ended.
const INTERRUPTED: u8 = 130;
const ABOUT: &str = "CLI tool for installing accessible React components";

#[derive(Parser)]
#[command(
  name = "maratus",
  about = help::about("Maratus", ABOUT),
  color = help::colour_choice(),
  styles = help::STYLES,
  disable_help_subcommand = true
)]
struct Cli {
  /// Config file [env: MARATUS_CONFIG_FILE] [default: maratus.json]
  #[arg(short, long, global = true, value_name = "PATH")]
  config_file: Option<PathBuf>,

  /// Show each external command that runs
  #[arg(long, global = true)]
  debug: bool,

  #[command(subcommand)]
  command: Option<Command>,
}

#[derive(Subcommand)]
enum Command {
  /// Add named components to the project
  Add(commands::add::Options),
  /// Initialize Maratus config
  Init(commands::init::Options),
}

fn main() -> ExitCode {
  let cli = Cli::parse();
  let config_file = config_file(cli.config_file);
  let runner = Runner::new(cli.debug);
  match run(cli.command, &runner, &config_file) {
    Ok(()) => ExitCode::SUCCESS,
    Err(message) => failed(&message),
  }
}

/// The flag's file, else the variable's, else the default.
#[expect(clippy::disallowed_methods, reason = "main reads the environment")]
fn config_file(flag: Option<PathBuf>) -> PathBuf {
  flag
    .or_else(|| {
      std::env::var_os(CONFIG_FILE_VARIABLE)
        .filter(|value| !value.is_empty())
        .map(PathBuf::from)
    })
    .unwrap_or_else(|| DEFAULT_CONFIG_FILE.into())
}

/// The package manager that started the command, when one did.
#[expect(clippy::disallowed_methods, reason = "main reads the environment")]
fn started_by() -> Option<PackageManager> {
  let agent = std::env::var(USER_AGENT_VARIABLE).ok()?;
  package_manager::from_user_agent(&agent)
}

#[expect(clippy::disallowed_methods, reason = "main reads the environment")]
fn run(
  command: Option<Command>,
  runner: &Runner,
  config_file: &Path,
) -> Result<(), String> {
  match command {
    Some(Command::Add(options)) => std::env::current_dir()
      .map_err(|error| format!("could not locate the project: {error}"))
      .and_then(|project| {
        commands::add::run(runner, &project, config_file, options)
          .map_err(|error| error.to_string())
      }),
    Some(Command::Init(options)) => {
      commands::init::run(runner, config_file, started_by(), options)
        .map_err(|error| error.to_string())
    }
    None => Cli::command()
      .print_help()
      .map_err(|error| format!("could not print help: {error}")),
  }
}

fn failed(message: &str) -> ExitCode {
  eprintln!("error: {message}");
  if interrupt::pending() {
    ExitCode::from(INTERRUPTED)
  } else {
    ExitCode::FAILURE
  }
}
