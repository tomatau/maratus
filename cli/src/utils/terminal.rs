use std::io::{IsTerminal, stdin, stdout};

/// Whether someone can answer a prompt.
pub fn is_interactive() -> bool {
    stdin().is_terminal() && stdout().is_terminal()
}
