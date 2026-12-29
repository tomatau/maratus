use std::io;
use std::process::{Child, Command, Stdio};

#[derive(Clone, Copy)]
pub struct Tree;

impl Tree {
  pub fn isolate(_: &mut Command) -> Self {
    Self
  }

  /// A `.cmd` shim is `cmd.exe` with the program under it, so end the tree.
  pub fn stop(self, child: &mut Child) -> io::Result<()> {
    let id = child.id().to_string();
    let ended = Command::new("taskkill")
      .args(["/T", "/F", "/PID", &id])
      .stdout(Stdio::null())
      .stderr(Stdio::null())
      .status();
    if !ended.is_ok_and(|status| status.success()) {
      // It may have ended already, which makes this fail harmlessly.
      let _ = child.kill();
    }
    child.wait()?;
    Ok(())
  }
}
