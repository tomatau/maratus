mod prompts;

use crate::config::{Layout, Style};
use crate::utils::files::{self, FilesError};
use crate::utils::process::Runner;
use crate::utils::terminal::{self, prompt::PromptError};
use clap::Args;
use clap::builder::NonEmptyStringValueParser;
use std::fmt;
use std::path::{Path, PathBuf};

/// Each option that a prompt chooses has a flag, which skips the prompt.
#[derive(Args)]
pub struct Options {
    /// Save without prompting, with defaults for what no flag sets
    #[arg(short, long)]
    yes: bool,

    /// Replace an existing config file
    #[arg(long)]
    overwrite: bool,

    /// Source directory, from the config file's folder [default: src]
    #[arg(long, value_name = "DIR", value_parser = NonEmptyStringValueParser::new())]
    src_dir: Option<String>,

    /// Components directory, under source [default: components]
    #[arg(long, value_name = "DIR", value_parser = NonEmptyStringValueParser::new())]
    components_dir: Option<String>,

    /// Lib directory, under source [default: lib]
    #[arg(long, value_name = "DIR", value_parser = NonEmptyStringValueParser::new())]
    lib_dir: Option<String>,

    /// Theme directory, under source [default: styles]
    #[arg(long, value_name = "DIR", value_parser = NonEmptyStringValueParser::new())]
    theme_dir: Option<String>,

    /// nested or flat [default: nested]
    #[arg(long)]
    layout: Option<Layout>,

    /// css-files, css-modules, or tailwind-css [default: css-files]
    #[arg(long)]
    style: Option<Style>,
}

#[derive(Debug)]
pub enum InitError {
    ConfigExists(PathBuf),
    Prompt(PromptError),
    Files(FilesError),
}

impl fmt::Display for InitError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::ConfigExists(path) => write!(
                formatter,
                "{} already exists; pass --overwrite to replace it",
                path.display()
            ),
            Self::Prompt(error) => write!(formatter, "{error}; no config was saved"),
            Self::Files(error) => write!(formatter, "{error}; no config was saved"),
        }
    }
}

impl From<PromptError> for InitError {
    fn from(error: PromptError) -> Self {
        Self::Prompt(error)
    }
}

impl From<FilesError> for InitError {
    fn from(error: FilesError) -> Self {
        Self::Files(error)
    }
}

pub fn run(runner: &Runner, config_file: &Path, options: Options) -> Result<(), InitError> {
    if !options.overwrite && files::exists(config_file)? {
        return Err(InitError::ConfigExists(config_file.to_owned()));
    }
    let ask = !options.yes && terminal::is_interactive();
    let config = prompts::complete(runner, config_file, options, ask)?;
    files::write(config_file, &config.to_json())?;
    Ok(())
}
