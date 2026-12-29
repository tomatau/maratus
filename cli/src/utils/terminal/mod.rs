pub mod prompt;

use std::io::{IsTerminal, stderr, stdin};

/// Whether someone can answer a prompt. Prompts are drawn on stderr.
pub fn is_interactive() -> bool {
    stdin().is_terminal() && stderr().is_terminal()
}
