//! The codemods that point each import at its file in the project.

mod internal;
mod relative;

use super::{PlanError, stage::StagedPackage};
use crate::commands::add::{AddError, gather::Input};
use crate::domains::placement::Placement;
use crate::utils::{paths::slash, process::Runner};
use std::path::Path;

pub fn rewrite(
  runner: &Runner,
  project: &Path,
  input: &Input,
  placement: &Placement<'_>,
  staged: &mut [StagedPackage<'_>],
) -> Result<(), AddError> {
  relative::rewrite(
    runner,
    &input.codemods,
    &input.relative,
    placement,
    staged,
  )?;
  internal::rewrite(runner, input, project, placement, staged)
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
