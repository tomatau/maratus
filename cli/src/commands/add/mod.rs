mod apply;
mod gather;
mod plan;

use crate::clients::{codemods::CodemodError, package_manager::InstallError};
use crate::config::ConfigError;
use crate::domains::{
    catalogue::CatalogueError,
    imports::ImportError,
    package::{PackageError, RangeConflict},
    placement::Collision,
    theme::ThemeError,
};
use crate::utils::{files::FilesError, process::Runner, terminal::prompt::PromptError};
use clap::Args;
use std::path::{Path, PathBuf};

#[derive(Args)]
pub struct Options {
    /// Components to add, by name; with none, pick from a list
    #[arg(value_name = "COMPONENT")]
    names: Vec<String>,
}

pub fn run(
    runner: &Runner,
    project: &Path,
    config_file: &Path,
    options: Options,
) -> Result<(), AddError> {
    let input = gather::gather(runner, project, config_file, options)?;
    let plan = plan::plan(runner, project, &input)?;
    let format_command = &input.config.format_command;
    apply::apply(runner, project, input.manager, format_command, plan)?;
    Ok(())
}

#[derive(Debug, thiserror::Error)]
pub enum AddError {
    #[error("no config at {}; run `maratus init` first", .0.display())]
    MissingConfig(PathBuf),
    #[error("{}: {}", .0.display(), .1)]
    Config(PathBuf, ConfigError),
    #[error("name at least one component to add, from: {0}")]
    NoNames(String),
    #[error("no components were selected; nothing was added")]
    NothingSelected,
    #[error("{0}; nothing was added")]
    Prompt(#[from] PromptError),
    #[error("missing {}", .0.display())]
    MissingFile(PathBuf),
    #[error("cannot read {}: {}", .0.display(), .1)]
    Json(PathBuf, serde_json::Error),
    #[error("cannot update {}: {}", .0.display(), .1)]
    Theme(PathBuf, ThemeError),
    #[error(transparent)]
    Range(#[from] RangeConflict),
    #[error(transparent)]
    Files(#[from] FilesError),
    #[error(transparent)]
    Catalogue(#[from] CatalogueError),
    #[error(transparent)]
    Install(#[from] InstallError),
    #[error(transparent)]
    Package(#[from] PackageError),
    #[error(transparent)]
    Codemod(#[from] CodemodError),
    #[error(transparent)]
    Collision(#[from] Collision),
    #[error(transparent)]
    Import(#[from] ImportError),
    #[error(transparent)]
    Plan(#[from] plan::PlanError),
}
