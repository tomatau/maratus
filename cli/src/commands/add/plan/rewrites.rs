//! The codemods that point each import at its file in the project.

mod internal;
mod relative;

use super::{PlanError, stage::Staged};
use crate::clients::codemods::{CodemodRunner, RUNNER_PACKAGE};
use crate::commands::add::{AddError, gather::Input};
use crate::domains::placement::Placement;
use crate::utils::{paths::slash, process::Runner};
use std::path::Path;

pub fn rewrite(
  runner: &Runner,
  project: &Path,
  input: &Input,
  placement: &Placement<'_>,
  staged: &mut Staged<'_>,
) -> Result<(), AddError> {
  let workspace = input.workspace.path();
  let runner_package =
    input
      .source
      .package_path(runner, workspace, RUNNER_PACKAGE)?;
  let codemods = CodemodRunner {
    runner,
    folder: input.source.folder(workspace),
    runner_package: &runner_package,
    workspace,
  };
  relative::rewrite(&codemods, &input.relative, placement, staged)?;
  internal::rewrite(&codemods, input, project, placement, staged)
}

fn relative_to(path: &Path, anchor: &Path) -> Result<String, PlanError> {
  let relative = path
    .strip_prefix(anchor)
    .map_err(|_| PlanError::WirePath(path.into()))?;
  wire(if relative.as_os_str().is_empty() {
    Path::new(".")
  } else {
    relative
  })
}

fn wire(path: &Path) -> Result<String, PlanError> {
  slash(path).ok_or_else(|| PlanError::WirePath(path.into()))
}
