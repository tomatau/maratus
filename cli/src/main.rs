mod commands;
mod config;
mod utils;

use clap::{CommandFactory, Parser, Subcommand};
use std::path::PathBuf;
use std::process::ExitCode;

const CONFIG_FILE_VARIABLE: &str = "MARATUS_CONFIG_FILE";
const DEFAULT_CONFIG_FILE: &str = "maratus.json";

/// Maratus CLI tool for installing accessible React components
#[derive(Parser)]
#[command(name = "maratus", disable_help_subcommand = true)]
struct Cli {
    /// Config file [env: MARATUS_CONFIG_FILE] [default: maratus.json]
    #[arg(short, long, global = true, value_name = "PATH")]
    config_file: Option<PathBuf>,

    /// Show each external command that runs
    #[arg(long, global = true)]
    #[expect(dead_code, reason = "`add` runs the first external commands")]
    debug: bool,

    #[command(subcommand)]
    command: Option<Command>,
}

#[derive(Subcommand)]
enum Command {
    /// Initialize Maratus config
    Init {
        /// Save the default config without prompting
        #[arg(short, long)]
        yes: bool,

        /// Replace an existing config file
        #[arg(long)]
        overwrite: bool,
    },
}

#[expect(clippy::disallowed_methods, reason = "main reads the environment")]
fn main() -> ExitCode {
    let cli = Cli::parse();
    let config_file = cli
        .config_file
        .or_else(|| {
            std::env::var_os(CONFIG_FILE_VARIABLE)
                .filter(|value| !value.is_empty())
                .map(PathBuf::from)
        })
        .unwrap_or_else(|| DEFAULT_CONFIG_FILE.into());

    let result = match cli.command {
        Some(Command::Init { yes, overwrite }) => {
            commands::init::run(&config_file, yes, overwrite).map_err(|error| error.to_string())
        }
        None => Cli::command()
            .print_help()
            .map_err(|error| format!("could not print help: {error}")),
    };

    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("error: {message}");
            ExitCode::FAILURE
        }
    }
}
